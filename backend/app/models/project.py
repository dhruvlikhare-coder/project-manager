from datetime import datetime
from typing import List

from beanie import Document, PydanticObjectId


class Project(Document):
    title: str
    description: str = ""
    start_date: datetime
    deadline: datetime
    completion_percentage: float = 0.0
    github_repo_url: str = ""
    members: List[PydanticObjectId] = []

    class Settings:
        name = "projects"
