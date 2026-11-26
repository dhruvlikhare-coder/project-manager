from datetime import datetime
from typing import Optional

from pydantic import BaseModel, field_validator

from app.models.task import TaskPriority, TaskStatus


class TaskCreate(BaseModel):
    title: str
    description: str = ""
    deadline: datetime
    priority: TaskPriority = TaskPriority.medium
    assignee: Optional[str] = None

    @field_validator("title")
    @classmethod
    def title_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Title cannot be empty")
        return v.strip()


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[TaskStatus] = None
    deadline: Optional[datetime] = None
    priority: Optional[TaskPriority] = None
    assignee: Optional[str] = None

    @field_validator("title")
    @classmethod
    def title_not_empty(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not v.strip():
            raise ValueError("Title cannot be empty")
        return v.strip() if v is not None else None


class TaskAssignee(BaseModel):
    id: str
    name: str
    email: str


class TaskResponse(BaseModel):
    id: str
    title: str
    description: str
    status: TaskStatus
    deadline: datetime
    priority: TaskPriority
    assignee: Optional[TaskAssignee] = None
    project: str
    project_title: str = ""
    is_overdue: bool = False
