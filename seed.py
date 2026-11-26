import asyncio
import os
import sys
from datetime import datetime, timedelta, timezone

# Allow running from project root: python seed.py
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "backend"))

from app.core.security import hash_password
from app.database import init_db
from app.models.comment import Comment
from app.models.deliverable import DeliverableFile
from app.models.notification import Notification
from app.models.project import Project
from app.models.task import Task, TaskPriority, TaskStatus
from app.models.user import Role, User
from app.services.progress import recalculate_project_progress


async def seed():
    await init_db()

    # Clear existing data so re-running seed.py gives a clean demo state
    await Notification.delete_all()
    await Comment.delete_all()
    await DeliverableFile.delete_all()
    await Task.delete_all()
    await Project.delete_all()
    await User.delete_all()

    now = datetime.now(timezone.utc)

    admin = User(
        name="Rohan Mehta",
        email="admin@pms.edu",
        password=hash_password("admin123"),
        role=Role.admin,
    )
    prof = User(
        name="Dr. Priya Nair",
        email="prof@pms.edu",
        password=hash_password("prof123"),
        role=Role.professor,
    )
    ta = User(
        name="Arjun Verma",
        email="ta@pms.edu",
        password=hash_password("ta123"),
        role=Role.ta,
    )
    s1 = User(
        name="Ananya Sharma",
        email="ananya@pms.edu",
        password=hash_password("student123"),
        role=Role.student,
    )
    s2 = User(
        name="Kabir Patel",
        email="kabir@pms.edu",
        password=hash_password("student123"),
        role=Role.student,
    )
    s3 = User(
        name="Sneha Iyer",
        email="sneha@pms.edu",
        password=hash_password("student123"),
        role=Role.student,
    )

    for u in (admin, prof, ta, s1, s2, s3):
        await u.insert()

    p1 = Project(
        title="Library Management System",
        description="Web portal for book borrowing, reservations, and fine tracking.",
        start_date=now - timedelta(days=14),
        deadline=now + timedelta(days=21),
        github_repo_url="https://github.com/example/library-management-system",
        members=[ta.id, s1.id, s2.id],
    )
    p2 = Project(
        title="Smart Attendance App",
        description="QR-based classroom attendance tracker with CSV export for faculty.",
        start_date=now - timedelta(days=10),
        deadline=now + timedelta(days=30),
        github_repo_url="https://github.com/example/smart-attendance-app",
        members=[ta.id, s2.id, s3.id],
    )
    await p1.insert()
    await p2.insert()

    tasks_p1 = [
        Task(
            title="Design database schema",
            description="Create ER diagram and Beanie models for books, loans, and members.",
            status=TaskStatus.done,
            deadline=now - timedelta(days=3),
            priority=TaskPriority.high,
            assignee=s1.id,
            project=p1.id,
        ),
        Task(
            title="Write SRS section 3",
            description="Document functional and non-functional requirements.",
            status=TaskStatus.under_review,
            deadline=now + timedelta(days=2),
            priority=TaskPriority.medium,
            assignee=s2.id,
            project=p1.id,
        ),
        Task(
            title="Implement book search endpoint",
            description="Add title and author filters with pagination.",
            status=TaskStatus.in_progress,
            deadline=now + timedelta(days=5),
            priority=TaskPriority.high,
            assignee=s1.id,
            project=p1.id,
        ),
        Task(
            title="Set up login form",
            description="Connect React login page to JWT endpoint.",
            status=TaskStatus.todo,
            deadline=now - timedelta(days=1),  # past deadline -> shows as Overdue
            priority=TaskPriority.medium,
            assignee=s2.id,
            project=p1.id,
        ),
    ]

    tasks_p2 = [
        Task(
            title="Build QR code generator",
            description="Generate time-limited QR tokens per lecture.",
            status=TaskStatus.done,
            deadline=now - timedelta(days=2),
            priority=TaskPriority.high,
            assignee=s3.id,
            project=p2.id,
        ),
        Task(
            title="Create attendance table view",
            description="Show student list with present/absent toggles.",
            status=TaskStatus.in_progress,
            deadline=now + timedelta(days=6),
            priority=TaskPriority.medium,
            assignee=s2.id,
            project=p2.id,
        ),
        Task(
            title="Prepare demo slides",
            description="Summarize architecture and test results for final demo.",
            status=TaskStatus.todo,
            deadline=now + timedelta(days=14),
            priority=TaskPriority.low,
            assignee=s3.id,
            project=p2.id,
        ),
    ]

    for t in tasks_p1 + tasks_p2:
        await t.insert()

    await recalculate_project_progress(p1.id)
    await recalculate_project_progress(p2.id)

    comments = [
        Comment(
            content="Schema looks clean. Please add an index on ISBN.",
            author=ta.id,
            task=tasks_p1[0].id,
            timestamp=now - timedelta(days=4),
        ),
        Comment(
            content="Added the ISBN index and updated the model.",
            author=s1.id,
            task=tasks_p1[0].id,
            timestamp=now - timedelta(days=3, hours=18),
        ),
        Comment(
            content="Uploaded draft SRS section 3 for review.",
            author=s2.id,
            task=tasks_p1[1].id,
            timestamp=now - timedelta(hours=12),
        ),
    ]
    for c in comments:
        await c.insert()

    await Notification(
        user=s1.id,
        message=f"Assigned to task: {tasks_p1[2].title}",
        task_id=str(tasks_p1[2].id),
        project_id=str(p1.id),
    ).insert()
    await Notification(
        user=s2.id,
        message=f"Assigned to task: {tasks_p1[3].title}",
        task_id=str(tasks_p1[3].id),
        project_id=str(p1.id),
    ).insert()

    print("Seed complete.")
    print("\nTest logins:")
    print("  Admin:     admin@pms.edu / admin123")
    print("  Professor: prof@pms.edu / prof123")
    print("  TA:        ta@pms.edu / ta123")
    print("  Student 1: ananya@pms.edu / student123")
    print("  Student 2: kabir@pms.edu / student123")
    print("  Student 3: sneha@pms.edu / student123")


if __name__ == "__main__":
    asyncio.run(seed())
