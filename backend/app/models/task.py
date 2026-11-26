from datetime import datetime
from enum import Enum
from typing import Optional

from beanie import Document, PydanticObjectId


class TaskStatus(str, Enum):
    todo = "To Do"
    in_progress = "In Progress"
    under_review = "Under Review"
    done = "Done"
    overdue = "Overdue"


class TaskPriority(str, Enum):
    low = "Low"
    medium = "Medium"
    high = "High"


class Task(Document):
    title: str
    description: str = ""
    status: TaskStatus = TaskStatus.todo
    deadline: datetime
    priority: TaskPriority = TaskPriority.medium
    assignee: Optional[PydanticObjectId] = None
    project: PydanticObjectId

    class Settings:
        name = "tasks"
