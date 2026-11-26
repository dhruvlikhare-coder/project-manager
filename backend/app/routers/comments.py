from beanie import PydanticObjectId
from fastapi import APIRouter, Depends, HTTPException

from app.core.deps import get_current_user
from app.models.comment import Comment
from app.models.project import Project
from app.models.task import Task
from app.models.user import Role, User
from app.schemas.comment import CommentCreate, CommentResponse, CommentUpdate

router = APIRouter(tags=["comments"])


async def _check_task_access(task_id: str, user: User) -> Task:
    task = await Task.get(PydanticObjectId(task_id))
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    if user.role == Role.student:
        project = await Project.get(task.project)
        if not project or user.id not in project.members:
            raise HTTPException(status_code=403, detail="Not allowed")
    return task


async def _comment_resp(c: Comment) -> CommentResponse:
    author = await User.get(c.author)
    return CommentResponse(
        id=str(c.id),
        content=c.content,
        timestamp=c.timestamp,
        author_id=str(c.author),
        author_name=author.name if author else "Unknown",
        task=str(c.task),
        edited=c.edited,
    )


@router.get("/api/tasks/{task_id}/comments", response_model=list[CommentResponse])
async def list_comments(task_id: str, user: User = Depends(get_current_user)):
    task = await _check_task_access(task_id, user)
    comments = await Comment.find(Comment.task == task.id).sort(+Comment.timestamp).to_list()
    return [await _comment_resp(c) for c in comments]


@router.post("/api/tasks/{task_id}/comments", response_model=CommentResponse, status_code=201)
async def create_comment(
    task_id: str,
    data: CommentCreate,
    user: User = Depends(get_current_user),
):
    task = await _check_task_access(task_id, user)
    comment = Comment(
        content=data.content,
        author=user.id,
        task=task.id,
    )
    await comment.insert()
    return await _comment_resp(comment)


@router.put("/api/comments/{comment_id}", response_model=CommentResponse)
async def update_comment(
    comment_id: str,
    data: CommentUpdate,
    user: User = Depends(get_current_user),
):
    comment = await Comment.get(PydanticObjectId(comment_id))
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")
    if comment.author != user.id:
        raise HTTPException(status_code=403, detail="Not allowed")

    comment.content = data.content
    comment.edited = True
    await comment.save()
    return await _comment_resp(comment)
