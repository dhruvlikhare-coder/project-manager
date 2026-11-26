import os
import uuid
from pathlib import Path

from beanie import PydanticObjectId
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse

from app.config import settings
from app.core.deps import get_current_user, require_role
from app.models.deliverable import ApprovalStatus, DeliverableFile
from app.models.project import Project
from app.models.task import Task, TaskStatus
from app.models.user import Role, User
from app.schemas.deliverable import DeliverableResponse, DeliverableReviewRequest
from app.services.progress import recalculate_project_progress

router = APIRouter(tags=["files"])


async def _deliverable_resp(d: DeliverableFile) -> DeliverableResponse:
    uploader = await User.get(d.uploaded_by)
    task = await Task.get(d.task)
    project = await Project.get(task.project) if task else None
    return DeliverableResponse(
        id=str(d.id),
        file_name=d.file_name,
        upload_date=d.upload_date,
        approval_status=d.approval_status,
        feedback=d.feedback,
        task=str(d.task),
        task_title=task.title if task else "",
        project=str(project.id) if project else "",
        project_title=project.title if project else "",
        uploaded_by_id=str(d.uploaded_by),
        uploaded_by_name=uploader.name if uploader else "Unknown",
    )


async def _check_task_access(task_id: str, user: User) -> Task:
    task = await Task.get(PydanticObjectId(task_id))
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if user.role == Role.student:
        project = await Project.get(task.project)
        if not project or user.id not in project.members:
            raise HTTPException(status_code=403, detail="Not allowed")
    return task


@router.post("/api/tasks/{task_id}/files", response_model=DeliverableResponse, status_code=201)
async def upload_deliverable(
    task_id: str,
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
):
    task = await _check_task_access(task_id, user)
    if user.role not in (Role.student, Role.ta):
        raise HTTPException(status_code=403, detail="Not allowed")

    content = await file.read()
    max_bytes = settings.max_file_size_mb * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=400,
            detail=f"File exceeds {settings.max_file_size_mb} MB limit",
        )

    upload_root = Path(settings.upload_dir)
    upload_root.mkdir(parents=True, exist_ok=True)

    original_name = os.path.basename(file.filename or "upload")
    stored_name = f"{uuid.uuid4().hex}_{original_name}"
    dest = upload_root / stored_name
    dest.write_bytes(content)

    deliverable = DeliverableFile(
        file_name=original_name,
        file_path=str(dest),
        task=task.id,
        uploaded_by=user.id,
    )
    await deliverable.insert()
    return await _deliverable_resp(deliverable)


@router.get("/api/tasks/{task_id}/files", response_model=list[DeliverableResponse])
async def list_task_files(task_id: str, user: User = Depends(get_current_user)):
    task = await _check_task_access(task_id, user)
    files = await DeliverableFile.find(DeliverableFile.task == task.id).sort(-DeliverableFile.upload_date).to_list()
    return [await _deliverable_resp(f) for f in files]


@router.get("/api/projects/{project_id}/files", response_model=list[DeliverableResponse])
async def list_project_files(project_id: str, user: User = Depends(get_current_user)):
    project = await Project.get(PydanticObjectId(project_id))
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if user.role == Role.student and user.id not in project.members:
        raise HTTPException(status_code=403, detail="Not allowed")

    tasks = await Task.find(Task.project == project.id).to_list()
    task_ids = [t.id for t in tasks]
    if not task_ids:
        return []
    files = await DeliverableFile.find({"task": {"$in": task_ids}}).sort(-DeliverableFile.upload_date).to_list()
    return [await _deliverable_resp(f) for f in files]


@router.get("/api/files", response_model=list[DeliverableResponse])
async def list_all_files(
    status: str = Query("", description="Filter by approval status"),
    user: User = Depends(require_role(Role.professor, Role.ta, Role.admin)),
):
    filters = {}
    if status:
        filters["approval_status"] = status
    files = await DeliverableFile.find(filters).sort(-DeliverableFile.upload_date).to_list()
    return [await _deliverable_resp(f) for f in files]


@router.get("/api/files/{file_id}/download")
async def download_file(file_id: str, user: User = Depends(get_current_user)):
    deliverable = await DeliverableFile.get(PydanticObjectId(file_id))
    if not deliverable:
        raise HTTPException(status_code=404, detail="File not found")

    await _check_task_access(str(deliverable.task), user)
    if not os.path.exists(deliverable.file_path):
        raise HTTPException(status_code=404, detail="File missing on disk")

    return FileResponse(path=deliverable.file_path, filename=deliverable.file_name)


@router.put("/api/files/{file_id}/review", response_model=DeliverableResponse)
async def review_deliverable(
    file_id: str,
    data: DeliverableReviewRequest,
    user: User = Depends(require_role(Role.professor)),
):
    if data.approval_status not in (ApprovalStatus.approved, ApprovalStatus.changes_requested):
        raise HTTPException(status_code=400, detail="Invalid review status")

    deliverable = await DeliverableFile.get(PydanticObjectId(file_id))
    if not deliverable:
        raise HTTPException(status_code=404, detail="File not found")

    deliverable.approval_status = data.approval_status
    deliverable.feedback = data.feedback.strip()
    await deliverable.save()

    task = await Task.get(deliverable.task)
    if task:
        if data.approval_status == ApprovalStatus.approved:
            task.status = TaskStatus.done
            await task.save()
        elif data.approval_status == ApprovalStatus.changes_requested and task.status == TaskStatus.done:
            task.status = TaskStatus.in_progress
            await task.save()
        await recalculate_project_progress(task.project)

    return await _deliverable_resp(deliverable)
