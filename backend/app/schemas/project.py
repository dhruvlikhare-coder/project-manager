from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel

from app.schemas.user import UserResponse


class ProjectCreate(BaseModel):
    title: str
    description: str = ""
    start_date: datetime
    deadline: datetime
    github_repo_url: str = ""


class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    deadline: Optional[datetime] = None
    github_repo_url: Optional[str] = None


class MemberAction(BaseModel):
    user_id: str


class ProjectResponse(BaseModel):
    id: str
    title: str
    description: str
    start_date: datetime
    deadline: datetime
    completion_percentage: float
    github_repo_url: str
    members: List[UserResponse]
