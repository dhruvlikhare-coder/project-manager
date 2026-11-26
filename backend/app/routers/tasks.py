from datetime import datetime, timezone

from beanie import PydanticObjectId
from fastapi import APIRouter, Depends, HTTPException

from app.core.deps import get_current_user, require_role
from app.models.notification import Notification
from app.models.project import Project
from app.models.task import Task, TaskStatus
from app.models.user import Role, User
from app.schemas.task import TaskAssignee, TaskCreate, TaskResponse, TaskUpdate
from app.services.progress import recalculate_project_progress

router = APIRouter(tags=["tasks"])


def _now_utc() -> datetime:
    return datetime.now(timezone.utc)


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


async def _task_resp(t: Task) -> TaskResponse:
    assignee_obj = None
    if t.assignee:
        u = await User.get(t.assignee)
        if u:
            assignee_obj = TaskAssignee(id=str(u.id), name=u.name, email=u.email)

    proj = await Project.get(t.project)
    overdue = t.status == TaskStatus.overdue or (
        t.status != TaskStatus.done and _as_utc(t.deadline) < _now_utc()
    )
    return TaskResponse(
        id=str(t.id),
        title=t.title,
        description=t.description,
        status=t.status,
        deadline=t.deadline,
        priority=t.priority,
        assignee=assignee_obj,
        project=str(t.project),
        project_title=proj.title if proj else "",
        is_overdue=overdue,
    )


@router.get("/api/projects/{project_id}/tasks", response_model=list[TaskResponse])
async def list_project_tasks(
    project_id: str,
    user: User = Depends(get_current_user),
):
    project = await Project.get(PydanticObjectId(project_id))
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if user.role == Role.student and user.id not in project.members:
        raise HTTPException(status_code=403, detail="Not allowed")

    tasks = await Task.find(Task.project == project.id).to_list()
    return [await _task_resp(t) for t in tasks]


@router.post("/api/projects/{project_id}/tasks", response_model=TaskResponse, status_code=201)
async def create_task(
    project_id: str,
    data: TaskCreate,
    user: User = Depends(require_role(Role.ta)),
):
    project = await Project.get(PydanticObjectId(project_id))
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if _as_utc(data.deadline) < _now_utc():
        raise HTTPException(status_code=400, detail="Deadline cannot be in the past")

    assignee_id = None
    if data.assignee:
        assignee_id = PydanticObjectId(data.assignee)
        if assignee_id not in project.members:
            raise HTTPException(status_code=400, detail="Assignee must be a project member")

    task = Task(
        title=data.title,
        description=data.description,
        deadline=data.deadline,
        priority=data.priority,
        assignee=assignee_id,
        project=project.id,
    )
    await task.insert()
    if assignee_id:
        await Notification(
            user=assignee_id,
            message=f"Assigned to task: {task.title}",
            task_id=str(task.id),
            project_id=str(project.id),
        ).insert()
    await recalculate_project_progress(project.id)
    return await _task_resp(task)


@router.get("/api/tasks/my", response_model=list[TaskResponse])
async def list_my_tasks(user: User = Depends(get_current_user)):
    tasks = await Task.find(Task.assignee == user.id).to_list()
    return [await _task_resp(t) for t in tasks]


@router.get("/api/tasks/{task_id}", response_model=TaskResponse)
async def get_task(task_id: str, user: User = Depends(get_current_user)):
    task = await Task.get(PydanticObjectId(task_id))
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    if user.role == Role.student:
        project = await Project.get(task.project)
        if not project or user.id not in project.members:
            raise HTTPException(status_code=403, detail="Not allowed")

    return await _task_resp(task)


@router.put("/api/tasks/{task_id}", response_model=TaskResponse)
async def update_task(
    task_id: str,
    data: TaskUpdate,
    user: User = Depends(get_current_user),
):
    task = await Task.get(PydanticObjectId(task_id))
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    # Students can only update status on their own assigned tasks
    if user.role == Role.student:
        if task.assignee != user.id:
            raise HTTPException(status_code=403, detail="Not allowed")
        if data.status is None:
            raise HTTPException(status_code=400, detail="Status is required")
        task.status = data.status
        await task.save()
        await recalculate_project_progress(task.project)
        return await _task_resp(task)

    if user.role != Role.ta:
        raise HTTPException(status_code=403, detail="Not allowed")

    project = await Project.get(task.project)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    updates = data.model_dump(exclude_unset=True)

    if "deadline" in updates and updates["deadline"] is not None:
        if _as_utc(updates["deadline"]) < _now_utc():
            raise HTTPException(status_code=400, detail="Deadline cannot be in the past")

    if "assignee" in updates:
        if updates["assignee"]:
            aid = PydanticObjectId(updates["assignee"])
            if aid not in project.members:
                raise HTTPException(status_code=400, detail="Assignee must be a project member")
            updates["assignee"] = aid
        else:
            updates["assignee"] = None

    old_assignee = task.assignee
    if updates:
        await task.set(updates)
        if "assignee" in updates and updates["assignee"] and updates["assignee"] != old_assignee:
            await Notification(
                user=updates["assignee"],
                message=f"Assigned to task: {task.title}",
                task_id=str(task.id),
                project_id=str(task.project),
            ).insert()
        await recalculate_project_progress(task.project)

    return await _task_resp(task)


@router.delete("/api/tasks/{task_id}")
async def delete_task(
    task_id: str,
    user: User = Depends(require_role(Role.ta)),
):
    task = await Task.get(PydanticObjectId(task_id))
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    project_id = task.project
    await task.delete()
    await recalculate_project_progress(project_id)
    return {"detail": "Deleted"}
