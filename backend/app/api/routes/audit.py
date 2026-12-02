"""Read access to the decision log (who moved a candidate, versus the AI proposal)."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, HTTPException, Query
from sqlmodel import col, select

from app.api.deps import CurrentUser, SessionDep
from app.models import AuditLog, Candidate, User, UserRole, Vacancy, role_str
from app.schemas.ats import DecisionLogItem

router = APIRouter(prefix="/audit", tags=["Audit"])

ACTION = "candidate.stage_changed"


def _uuid(value: object) -> uuid.UUID | None:
    try:
        return uuid.UUID(str(value))
    except (TypeError, ValueError):
        return None


@router.get("/decisions", response_model=list[DecisionLogItem])
async def list_decisions(
    session: SessionDep,
    current_user: CurrentUser,
    limit: int = Query(default=100, ge=1, le=500),
) -> list[DecisionLogItem]:
    if role_str(current_user.role) not in {
        UserRole.ADMINISTRATOR.value,
        UserRole.SUPERUSER.value,
        UserRole.HR.value,
    }:
        raise HTTPException(status_code=403, detail="Audit access required")
    rows = (
        await session.exec(
            select(AuditLog)
            .where(
                AuditLog.tenant_id == current_user.tenant_id,
                AuditLog.action == ACTION,
            )
            .order_by(col(AuditLog.created_at).desc())
            .limit(limit)
        )
    ).all()
    candidate_ids = {row.entity_id for row in rows if row.entity_id}
    vacancy_ids = {
        v for v in (_uuid(row.metadata_.get("vacancy_id")) for row in rows) if v
    }
    actor_ids = {row.user_id for row in rows if row.user_id}
    candidates = (
        {
            c.id: c
            for c in (
                await session.exec(
                    select(Candidate).where(col(Candidate.id).in_(candidate_ids))
                )
            ).all()
        }
        if candidate_ids
        else {}
    )
    vacancies = (
        {
            v.id: v
            for v in (
                await session.exec(
                    select(Vacancy).where(col(Vacancy.id).in_(vacancy_ids))
                )
            ).all()
        }
        if vacancy_ids
        else {}
    )
    actors = (
        {
            u.id: u
            for u in (
                await session.exec(select(User).where(col(User.id).in_(actor_ids)))
            ).all()
        }
        if actor_ids
        else {}
    )

    items: list[DecisionLogItem] = []
    for row in rows:
        meta = row.metadata_ or {}
        candidate = candidates.get(row.entity_id) if row.entity_id else None
        questionnaire = (candidate.questionnaire if candidate else {}) or {}
        candidate_name = (
            str(questionnaire.get("name") or "").strip()
            or " ".join(
                str(questionnaire.get(key) or "")
                for key in ("surname", "first_name", "patronymic")
            ).strip()
            or (candidate.email if candidate else None)
        )
        vacancy_id = _uuid(meta.get("vacancy_id"))
        vacancy = vacancies.get(vacancy_id) if vacancy_id else None
        actor = actors.get(row.user_id) if row.user_id else None
        items.append(
            DecisionLogItem(
                id=row.id,
                created_at=row.created_at,
                actor_name=(
                    " ".join(filter(None, [actor.first_name, actor.last_name])).strip()
                    or actor.email
                )
                if actor
                else None,
                candidate_id=row.entity_id,
                candidate_name=candidate_name or None,
                vacancy_id=vacancy_id,
                vacancy_title=vacancy.title if vacancy else None,
                from_stage=meta.get("from_stage") or None,
                to_stage=meta.get("to_stage") or None,
                ai_recommended=[
                    str(item) for item in meta.get("ai_recommended", []) if item
                ],
                ai_decision=str(meta.get("ai_decision") or "no_ai"),
            )
        )
    return items
