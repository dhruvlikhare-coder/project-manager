from datetime import datetime, timezone
from enum import Enum

from beanie import Document, PydanticObjectId
from pydantic import Field


class ApprovalStatus(str, Enum):
    pending = "Pending"
    approved = "Approved"
    changes_requested = "Changes Requested"


class DeliverableFile(Document):
    file_name: str
    file_path: str
    upload_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    approval_status: ApprovalStatus = ApprovalStatus.pending
    feedback: str = ""
    task: PydanticObjectId
    uploaded_by: PydanticObjectId

    class Settings:
        name = "deliverables"
