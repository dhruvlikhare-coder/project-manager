from datetime import datetime, timezone

from beanie import Document, PydanticObjectId
from pydantic import Field


class Comment(Document):
    content: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    author: PydanticObjectId
    task: PydanticObjectId
    edited: bool = False

    class Settings:
        name = "comments"
