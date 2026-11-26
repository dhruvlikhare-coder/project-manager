import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from beanie import PydanticObjectId
from fastapi.testclient import TestClient

from app.core.deps import get_current_user
from app.core.security import hash_password
from app.main import app
from app.models.task import TaskStatus
from app.models.user import Role
from app.services.progress import recalculate_project_progress


@pytest.fixture
def client():
    with patch("app.main.init_db", AsyncMock()):
        with TestClient(app) as c:
            yield c
    app.dependency_overrides.clear()


def test_login_success(client):
    fake_user = SimpleNamespace(
        id=PydanticObjectId(),
        name="Ananya Sharma",
        email="ananya@pms.edu",
        password=hash_password("student123"),
        role=Role.student,
        is_active=True,
    )
    with patch("app.routers.auth.User") as MockUser:
        MockUser.find_one = AsyncMock(return_value=fake_user)
        res = client.post(
            "/api/auth/login",
            json={"email": "ananya@pms.edu", "password": "student123"},
        )
    assert res.status_code == 200
    body = res.json()
    assert "access_token" in body
    assert body["user"]["email"] == "ananya@pms.edu"


def test_login_bad_password(client):
    fake_user = SimpleNamespace(
        id=PydanticObjectId(),
        name="Ananya Sharma",
        email="ananya@pms.edu",
        password=hash_password("student123"),
        role=Role.student,
        is_active=True,
    )
    with patch("app.routers.auth.User") as MockUser:
        MockUser.find_one = AsyncMock(return_value=fake_user)
        res = client.post(
            "/api/auth/login",
            json={"email": "ananya@pms.edu", "password": "wrongpassword"},
        )
    assert res.status_code == 401
    assert res.json()["detail"] == "Invalid email or password"


def test_student_cannot_create_project(client):
    student = SimpleNamespace(
        id=PydanticObjectId(),
        name="Kabir Patel",
        email="kabir@pms.edu",
        role=Role.student,
        is_active=True,
    )
    app.dependency_overrides[get_current_user] = lambda: student

    res = client.post(
        "/api/projects/",
        json={
            "title": "Unauthorized Project",
            "description": "Should fail",
            "start_date": "2026-12-01T00:00:00Z",
            "deadline": "2026-12-20T00:00:00Z",
        },
    )
    assert res.status_code == 403
    assert res.json()["detail"] == "Not allowed"


def test_progress_calculation():
    project_id = PydanticObjectId()
    fake_project = SimpleNamespace(id=project_id, completion_percentage=0.0, save=AsyncMock())
    fake_tasks = [
        SimpleNamespace(status=TaskStatus.done),
        SimpleNamespace(status=TaskStatus.done),
        SimpleNamespace(status=TaskStatus.in_progress),
        SimpleNamespace(status=TaskStatus.todo),
    ]

    mock_query = MagicMock()
    mock_query.to_list = AsyncMock(return_value=fake_tasks)

    with (
        patch("app.services.progress.Project.get", AsyncMock(return_value=fake_project)),
        patch("app.services.progress.Task") as MockTask,
    ):
        MockTask.find.return_value = mock_query
        pct = asyncio.run(recalculate_project_progress(project_id))

    assert pct == 50.0
    assert fake_project.completion_percentage == 50.0
    fake_project.save.assert_awaited_once()
