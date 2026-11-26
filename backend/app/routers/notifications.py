from datetime import datetime, timedelta, timezone

from beanie import PydanticObjectId
from fastapi import APIRouter, Depends, HTTPException

from app.core.deps import get_current_user
from app.models.notification import Notification
from app.models.task import Task, TaskStatus
from app.models.user import User

router = APIRouter(prefix="/api/notifications", tags=["notifications"])


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


@router.get("/")
async def list_notifications(user: User = Depends(get_current_user)):
    stored = (
        await Notification.find(Notification.user == user.id)
        .sort(-Notification.created_at)
        .limit(20)
        .to_list()
    )

    items = [
        {
            "id": str(n.id),
            "message": n.message,
            "task_id": n.task_id,
            "project_id": n.project_id,
            "is_read": n.is_read,
            "created_at": n.created_at.isoformat(),
            "persistent": True,
        }
        for n in stored
    ]

    # Add computed near-deadline / overdue alerts for assigned tasks
    now = datetime.now(timezone.utc)
    soon = now + timedelta(hours=48)
    my_tasks = await Task.find(Task.assignee == user.id).to_list()
    for t in my_tasks:
        if t.status == TaskStatus.done:
            continue
        due = _as_utc(t.deadline)
        if due < now:
            items.insert(0, {
                "id": f"overdue-{t.id}",
                "message": f"Task overdue: {t.title}",
                "task_id": str(t.id),
                "project_id": str(t.project),
                "is_read": False,
                "created_at": t.deadline.isoformat(),
                "persistent": False,
            })
        elif due <= soon:
            items.insert(0, {
                "id": f"due-soon-{t.id}",
                "message": f"Due soon: {t.title}",
                "task_id": str(t.id),
                "project_id": str(t.project),
                "is_read": False,
                "created_at": t.deadline.isoformat(),
                "persistent": False,
            })

    return items


@router.put("/read-all")
async def mark_all_read(user: User = Depends(get_current_user)):
    await Notification.find(
        Notification.user == user.id, Notification.is_read == False
    ).update({"$set": {"is_read": True}})
    return {"detail": "All marked as read"}


@router.put("/{notif_id}/read")
async def mark_read(notif_id: str, user: User = Depends(get_current_user)):
    notif = await Notification.get(PydanticObjectId(notif_id))
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    if notif.user != user.id:
        raise HTTPException(status_code=403, detail="Not allowed")
    notif.is_read = True
    await notif.save()
    return {"detail": "Marked as read"}
