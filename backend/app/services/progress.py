from beanie import PydanticObjectId

from app.models.project import Project
from app.models.task import Task, TaskStatus


async def recalculate_project_progress(project_id: PydanticObjectId) -> float:
    project = await Project.get(project_id)
    if not project:
        return 0.0

    tasks = await Task.find(Task.project == project_id).to_list()
    if not tasks:
        pct = 0.0
    else:
        done_count = sum(1 for t in tasks if t.status == TaskStatus.done)
        pct = round((done_count / len(tasks)) * 100, 1)

    project.completion_percentage = pct
    await project.save()
    return pct
