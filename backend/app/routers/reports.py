import io
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse

from app.core.deps import require_role
from app.models.user import Role, User
from app.services.reports import build_report_data, generate_csv, generate_pdf

router = APIRouter(prefix="/api/reports", tags=["reports"])


def _parse_date(val: Optional[str]) -> Optional[datetime]:
    if not val:
        return None
    return datetime.fromisoformat(val.replace("Z", "+00:00"))


@router.get("/preview")
async def preview_report(
    project_id: Optional[str] = Query(None),
    member_id: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    user: User = Depends(require_role(Role.admin, Role.professor, Role.ta)),
):
    return await build_report_data(
        project_id=project_id or None,
        member_id=member_id or None,
        start_date=_parse_date(start_date),
        end_date=_parse_date(end_date),
    )


@router.get("/export/csv")
async def export_csv(
    project_id: Optional[str] = Query(None),
    member_id: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    user: User = Depends(require_role(Role.admin, Role.professor, Role.ta)),
):
    data = await build_report_data(
        project_id=project_id or None,
        member_id=member_id or None,
        start_date=_parse_date(start_date),
        end_date=_parse_date(end_date),
    )
    csv_text = generate_csv(data)
    return StreamingResponse(
        io.BytesIO(csv_text.encode("utf-8")),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=pms_report.csv"},
    )


@router.get("/export/pdf")
async def export_pdf(
    project_id: Optional[str] = Query(None),
    member_id: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    user: User = Depends(require_role(Role.admin, Role.professor, Role.ta)),
):
    data = await build_report_data(
        project_id=project_id or None,
        member_id=member_id or None,
        start_date=_parse_date(start_date),
        end_date=_parse_date(end_date),
    )
    pdf_bytes = generate_pdf(data)
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=pms_report.pdf"},
    )
