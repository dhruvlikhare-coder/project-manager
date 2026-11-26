from datetime import datetime

from pydantic import BaseModel

from app.models.deliverable import ApprovalStatus


class DeliverableReviewRequest(BaseModel):
    approval_status: ApprovalStatus
    feedback: str = ""


class DeliverableResponse(BaseModel):
    id: str
    file_name: str
    upload_date: datetime
    approval_status: ApprovalStatus
    feedback: str = ""
    task: str
    task_title: str = ""
    project: str = ""
    project_title: str = ""
    uploaded_by_id: str
    uploaded_by_name: str
