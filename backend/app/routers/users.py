from typing import Optional

from beanie import PydanticObjectId
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.models.user import User, Role
from app.schemas.user import UserResponse
from app.core.deps import require_role

router = APIRouter(prefix="/api/users", tags=["users"])


class UserAdminUpdate(BaseModel):
    role: Optional[Role] = None
    is_active: Optional[bool] = None


@router.get("/", response_model=list[UserResponse])
async def list_users(user: User = Depends(require_role(Role.admin, Role.professor, Role.ta))):
    users = await User.find_all().to_list()
    return [
        UserResponse(
            id=str(u.id), name=u.name, email=u.email,
            role=u.role, is_active=u.is_active,
        )
        for u in users
    ]


@router.put("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: str,
    data: UserAdminUpdate,
    admin: User = Depends(require_role(Role.admin)),
):
    target = await User.get(PydanticObjectId(user_id))
    if not target:
        raise HTTPException(status_code=404, detail="User not found")

    if data.is_active is False and target.id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot disable your own account")

    if data.role is not None:
        target.role = data.role
    if data.is_active is not None:
        target.is_active = data.is_active
    await target.save()

    return UserResponse(
        id=str(target.id),
        name=target.name,
        email=target.email,
        role=target.role,
        is_active=target.is_active,
    )
