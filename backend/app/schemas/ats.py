"""ATS API request/response schemas (OpenAPI-aligned)."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.models import CandidateStatus, VacancyStatus


class Pagination(BaseModel):
    page: int
    page_size: int
    total: int
    total_pages: int


EmploymentType = Literal["full-time", "part-time", "internship"]


def _check_salary_range(low: int | None, high: int | None) -> None:
    if low is not None and high is not None and low > high:
        raise ValueError("salary_min must not exceed salary_max")


class CreateVacancyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1, max_length=255)
    status: VacancyStatus = VacancyStatus.DRAFT
    department: str | None = Field(default=None, max_length=255)
    description: str | None = None
    requirements: list[str] = Field(default_factory=list)
    location: str | None = Field(default=None, max_length=255)
    employment_type: EmploymentType | None = None
    salary_min: int | None = Field(default=None, ge=0)
    salary_max: int | None = Field(default=None, ge=0)
    experience: str | None = Field(default=None, max_length=255)
    recruiter: str | None = Field(default=None, max_length=255)

    @model_validator(mode="after")
    def _salary_range(self) -> CreateVacancyRequest:
        _check_salary_range(self.salary_min, self.salary_max)
        return self


class UpdateVacancyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str | None = Field(default=None, min_length=1, max_length=255)
    status: VacancyStatus | None = None
    department: str | None = Field(default=None, max_length=255)
    description: str | None = None
    requirements: list[str] | None = None
    location: str | None = Field(default=None, max_length=255)
    employment_type: EmploymentType | None = None
    salary_min: int | None = Field(default=None, ge=0)
    salary_max: int | None = Field(default=None, ge=0)
    experience: str | None = Field(default=None, max_length=255)
    recruiter: str | None = Field(default=None, max_length=255)

    @model_validator(mode="after")
    def _salary_range(self) -> UpdateVacancyRequest:
        _check_salary_range(self.salary_min, self.salary_max)
        return self


class PipelineStagePublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    stage_name: str
    sort_order: int


class VacancyPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    tenant_id: uuid.UUID
    title: str
    department: str | None = None
    description: str | None = None
    requirements: list[Any] = Field(default_factory=list)
    location: str | None = None
    employment_type: str | None = None
    salary_min: int | None = None
    salary_max: int | None = None
    experience: str | None = None
    recruiter: str | None = None
    status: VacancyStatus
    created_by: uuid.UUID
    created_at: datetime | None = None
    updated_at: datetime | None = None
    assigned_candidate_ids: list[uuid.UUID] = Field(default_factory=list)
    stages: list[PipelineStagePublic] = Field(default_factory=list)


class PublicVacancy(BaseModel):
    """Guest-safe vacancy projection (FR-01): no internal ids or pipeline."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    department: str | None = None
    description: str | None = None
    requirements: list[Any] = Field(default_factory=list)
    created_at: datetime | None = None


class PagedVacancyResponse(BaseModel):
    items: list[VacancyPublic]
    pagination: Pagination


class CreateCandidateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    questionnaire: dict[str, Any]
    email: str | None = Field(default=None, max_length=255)
    resume_url: str | None = None
    gemini_consent_attested: bool = False


class UpdateQuestionnaireRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    questionnaire: dict[str, Any]


class AssignCandidateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    vacancy_id: uuid.UUID


class UpdateApplicationStageRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    vacancy_id: uuid.UUID
    stage_id: uuid.UUID
    scheduled_at: datetime | None = None


class ApplyToVacancyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")


class ApplicationPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    tenant_id: uuid.UUID
    vacancy_id: uuid.UUID
    candidate_id: uuid.UUID
    current_stage_id: uuid.UUID
    status: str
    created_at: datetime | None = None
    updated_at: datetime | None = None


class CandidateVacancyScore(BaseModel):
    vacancy_id: uuid.UUID
    vacancy_title: str
    score: float = Field(ge=0, le=10)


class CandidatePublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    tenant_id: uuid.UUID
    user_id: uuid.UUID | None = None
    email: str | None = None
    status: CandidateStatus
    questionnaire: dict[str, Any] = Field(default_factory=dict)
    resume_url: str | None = None
    active_package_id: uuid.UUID | None = None
    active_application_id: uuid.UUID | None = None
    assigned_vacancy_id: uuid.UUID | None = None
    current_stage_id: uuid.UUID | None = None
    current_stage_name: str | None = None
    ai_score: float | None = None
    ai_rankings: list[CandidateVacancyScore] = Field(default_factory=list)
    created_at: datetime | None = None
    updated_at: datetime | None = None


class PagedCandidateResponse(BaseModel):
    items: list[CandidatePublic]
    pagination: Pagination


class ResumeUrlResponse(BaseModel):
    url: str
    expires_in: int = 900


class CandidateEvaluationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    vacancy_id: uuid.UUID


class EvaluationCriterion(BaseModel):
    criterion: str = Field(min_length=1, max_length=250)
    status: Literal["met", "partial", "not_found"]
    evidence: str = Field(max_length=600)


class EvaluationFlag(BaseModel):
    flag: str = Field(min_length=1, max_length=250)
    status: Literal["matched", "not_found"]
    evidence: str = Field(max_length=600)


class EvaluationRecommendation(BaseModel):
    action: Literal["review", "interview", "rejected"]
    title: str = Field(min_length=1, max_length=120)
    reason: str = Field(min_length=1, max_length=500)
    evidence: str = Field(max_length=600)
    stage_name: str | None = Field(default=None, max_length=100)


class CandidateEvaluationResponse(BaseModel):
    match_score: int = Field(ge=0, le=100)
    summary: str = Field(min_length=1, max_length=1200)
    criteria: list[EvaluationCriterion] = Field(max_length=20)
    green_flags: list[EvaluationFlag] = Field(max_length=100)
    red_flags: list[EvaluationFlag] = Field(max_length=100)
    strengths: list[str] = Field(max_length=10)
    gaps: list[str] = Field(max_length=10)
    follow_up_questions: list[str] = Field(max_length=10)
    recommendations: list[EvaluationRecommendation] = Field(max_length=3)


class SavedCandidateEvaluation(BaseModel):
    """Last stored AI evaluation of a candidate for a vacancy."""

    vacancy_id: uuid.UUID
    evaluated_at: datetime
    evaluation: CandidateEvaluationResponse


class DecisionLogItem(BaseModel):
    """One stage change with how it relates to the last AI recommendation."""

    id: uuid.UUID
    created_at: datetime
    actor_name: str | None = None
    candidate_id: uuid.UUID | None = None
    candidate_name: str | None = None
    vacancy_id: uuid.UUID | None = None
    vacancy_title: str | None = None
    from_stage: str | None = None
    to_stage: str | None = None
    ai_recommended: list[str] = Field(default_factory=list)
    # followed | other_option | differs | no_ai
    ai_decision: str = "no_ai"


class AdminDashboard(BaseModel):
    role: str = "administrator"
    total_candidates: int = 0
    unassigned_candidates: int = 0
    pending_hitl: int = 0
    total_vacancies: int = 0
    open_vacancies: int = 0
    total_users: int = 0
    unread_notifications: int = 0
    recent_pending_packages: list[dict[str, Any]] = Field(default_factory=list)


class HRDashboard(BaseModel):
    role: str = "hr"
    candidates_created_by_me: int = 0
    total_candidates: int = 0
    open_vacancies: int = 0
    unread_notifications: int = 0


class ManagerDashboard(BaseModel):
    role: str = "manager"
    assigned_candidates: int = 0
    pending_hitl: int = 0
    open_vacancies: int = 0
    unread_notifications: int = 0


class CandidateDashboard(BaseModel):
    role: str = "candidate"
    questionnaire_filled: bool = False
    status: CandidateStatus = CandidateStatus.UNASSIGNED
    assigned_vacancy: dict[str, Any] | None = None
