import csv
import io
from datetime import datetime, timezone
from typing import Optional

from beanie import PydanticObjectId
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.models.project import Project
from app.models.task import Task, TaskStatus
from app.models.user import User


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


async def build_report_data(
    project_id: Optional[str] = None,
    member_id: Optional[str] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
) -> dict:
    now = datetime.now(timezone.utc)

    if project_id:
        proj = await Project.get(PydanticObjectId(project_id))
        projects = [proj] if proj else []
    else:
        projects = await Project.find_all().to_list()

    project_ids = [p.id for p in projects]
    task_query: dict = {"project": {"$in": project_ids}} if project_ids else {"project": None}
    if member_id:
        task_query["assignee"] = PydanticObjectId(member_id)

    all_tasks = await Task.find(task_query).to_list() if project_ids else []

    if start_date:
        sd = _as_utc(start_date)
        all_tasks = [t for t in all_tasks if _as_utc(t.deadline) >= sd]
    if end_date:
        ed = _as_utc(end_date)
        all_tasks = [t for t in all_tasks if _as_utc(t.deadline) <= ed]

    project_rows = []
    for p in projects:
        p_tasks = [t for t in all_tasks if t.project == p.id]
        total = len(p_tasks)
        done = sum(1 for t in p_tasks if t.status == TaskStatus.done)
        overdue = sum(
            1 for t in p_tasks
            if t.status == TaskStatus.overdue or (t.status != TaskStatus.done and _as_utc(t.deadline) < now)
        )
        pct = round((done / total) * 100, 1) if total else p.completion_percentage
        project_rows.append({
            "id": str(p.id),
            "title": p.title,
            "deadline": p.deadline.strftime("%d %b %Y"),
            "total_tasks": total,
            "done_tasks": done,
            "overdue_tasks": overdue,
            "completion_percentage": pct,
        })

    if member_id:
        u = await User.get(PydanticObjectId(member_id))
        users = [u] if u else []
    else:
        users = await User.find_all().to_list()

    workload_rows = []
    for u in users:
        u_tasks = [t for t in all_tasks if t.assignee == u.id]
        if not u_tasks and not member_id:
            continue
        total = len(u_tasks)
        done = sum(1 for t in u_tasks if t.status == TaskStatus.done)
        in_prog = sum(1 for t in u_tasks if t.status == TaskStatus.in_progress)
        overdue = sum(
            1 for t in u_tasks
            if t.status == TaskStatus.overdue or (t.status != TaskStatus.done and _as_utc(t.deadline) < now)
        )
        workload_rows.append({
            "id": str(u.id),
            "name": u.name,
            "email": u.email,
            "role": u.role.value,
            "total_tasks": total,
            "done_tasks": done,
            "in_progress_tasks": in_prog,
            "overdue_tasks": overdue,
        })

    return {"projects": project_rows, "workload": workload_rows}


def generate_csv(data: dict) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf)

    writer.writerow(["Project Progress"])
    writer.writerow(["Title", "Deadline", "Total Tasks", "Done Tasks", "Overdue Tasks", "Completion %"])
    for p in data["projects"]:
        writer.writerow([
            p["title"],
            p["deadline"],
            p["total_tasks"],
            p["done_tasks"],
            p["overdue_tasks"],
            f"{p['completion_percentage']}%",
        ])

    writer.writerow([])
    writer.writerow(["Member Workload"])
    writer.writerow(["Name", "Email", "Role", "Total Tasks", "Done", "In Progress", "Overdue"])
    for w in data["workload"]:
        writer.writerow([
            w["name"],
            w["email"],
            w["role"],
            w["total_tasks"],
            w["done_tasks"],
            w["in_progress_tasks"],
            w["overdue_tasks"],
        ])

    return buf.getvalue()


def generate_pdf(data: dict) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=letter)
    styles = getSampleStyleSheet()
    elements = []

    elements.append(Paragraph("Project Management System - Report", styles["Title"]))
    elements.append(Paragraph(f"Generated: {datetime.now().strftime('%d %b %Y %H:%M')}", styles["Normal"]))
    elements.append(Spacer(1, 16))

    elements.append(Paragraph("Project Progress", styles["Heading2"]))
    proj_table_data = [["Title", "Deadline", "Total", "Done", "Overdue", "Completion"]]
    for p in data["projects"]:
        proj_table_data.append([
            p["title"],
            p["deadline"],
            str(p["total_tasks"]),
            str(p["done_tasks"]),
            str(p["overdue_tasks"]),
            f"{p['completion_percentage']}%",
        ])
    if len(proj_table_data) == 1:
        proj_table_data.append(["No projects", "-", "0", "0", "0", "0%"])

    table_style = TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#2f5d9f")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e1e4e8")),
        ("PADDING", (0, 0), (-1, -1), 6),
    ])

    t1 = Table(proj_table_data, repeatRows=1)
    t1.setStyle(table_style)
    elements.append(t1)
    elements.append(Spacer(1, 20))

    elements.append(Paragraph("Member Workload", styles["Heading2"]))
    work_table_data = [["Name", "Role", "Total", "Done", "In Progress", "Overdue"]]
    for w in data["workload"]:
        work_table_data.append([
            w["name"],
            w["role"],
            str(w["total_tasks"]),
            str(w["done_tasks"]),
            str(w["in_progress_tasks"]),
            str(w["overdue_tasks"]),
        ])
    if len(work_table_data) == 1:
        work_table_data.append(["No member tasks", "-", "0", "0", "0", "0"])

    t2 = Table(work_table_data, repeatRows=1)
    t2.setStyle(table_style)
    elements.append(t2)

    doc.build(elements)
    return buf.getvalue()
