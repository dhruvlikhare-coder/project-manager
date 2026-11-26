from fastapi import APIRouter, HTTPException, Depends, Query
from beanie import PydanticObjectId

from app.models.project import Project
from app.models.user import User, Role
from app.schemas.project import (
    ProjectCreate,
    ProjectUpdate,
    ProjectResponse,
    MemberAction,
)
from app.schemas.user import UserResponse
from app.core.deps import get_current_user, require_role

router = APIRouter(prefix="/api/projects", tags=["projects"])


def _user_resp(u: User) -> UserResponse:
    return UserResponse(
        id=str(u.id), name=u.name, email=u.email,
        role=u.role, is_active=u.is_active,
    )


async def _project_resp(p: Project) -> ProjectResponse:
    members = await User.find({"_id": {"$in": p.members}}).to_list()
    return ProjectResponse(
        id=str(p.id),
        title=p.title,
        description=p.description,
        start_date=p.start_date,
        deadline=p.deadline,
        completion_percentage=p.completion_percentage,
        github_repo_url=p.github_repo_url,
        members=[_user_resp(m) for m in members],
    )


@router.get("/", response_model=list[ProjectResponse])
async def list_projects(
    search: str = Query("", description="Filter by title"),
    user: User = Depends(get_current_user),
):
    filters = {}
    if search:
        filters["title"] = {"$regex": search, "$options": "i"}

    # students only see projects they belong to
    if user.role == Role.student:
        filters["members"] = user.id

    projects = await Project.find(filters).to_list()
    return [await _project_resp(p) for p in projects]


@router.post("/", response_model=ProjectResponse, status_code=201)
async def create_project(
    data: ProjectCreate,
    user: User = Depends(require_role(Role.ta)),
):
    if data.deadline <= data.start_date:
        raise HTTPException(status_code=400, detail="Deadline must be after start date")

    project = Project(
        title=data.title,
        description=data.description,
        start_date=data.start_date,
        deadline=data.deadline,
        github_repo_url=data.github_repo_url,
    )
    await project.insert()
    return await _project_resp(project)


@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(project_id: str, user: User = Depends(get_current_user)):
    project = await Project.get(PydanticObjectId(project_id))
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if user.role == Role.student and user.id not in project.members:
        raise HTTPException(status_code=403, detail="Not allowed")

    return await _project_resp(project)


@router.put("/{project_id}", response_model=ProjectResponse)
async def update_project(
    project_id: str,
    data: ProjectUpdate,
    user: User = Depends(require_role(Role.ta)),
):
    project = await Project.get(PydanticObjectId(project_id))
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    update_data = data.model_dump(exclude_none=True)
    if update_data:
        await project.set(update_data)

    return await _project_resp(project)


@router.delete("/{project_id}")
async def delete_project(
    project_id: str,
    user: User = Depends(require_role(Role.ta, Role.admin)),
):
    project = await Project.get(PydanticObjectId(project_id))
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    await project.delete()
    return {"detail": "Deleted"}


@router.post("/{project_id}/members", response_model=ProjectResponse)
async def add_member(
    project_id: str,
    data: MemberAction,
    user: User = Depends(require_role(Role.ta)),
):
    project = await Project.get(PydanticObjectId(project_id))
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    member = await User.get(PydanticObjectId(data.user_id))
    if not member:
        raise HTTPException(status_code=404, detail="User not found")
    if member.id in project.members:
        raise HTTPException(status_code=400, detail="Already a member")

    project.members.append(member.id)
    await project.save()
    return await _project_resp(project)


@router.delete("/{project_id}/members/{member_id}", response_model=ProjectResponse)
async def remove_member(
    project_id: str,
    member_id: str,
    user: User = Depends(require_role(Role.ta)),
):
    project = await Project.get(PydanticObjectId(project_id))
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    mid = PydanticObjectId(member_id)
    if mid not in project.members:
        raise HTTPException(status_code=400, detail="Not a member")

    project.members.remove(mid)
    await project.save()
    return await _project_resp(project)
