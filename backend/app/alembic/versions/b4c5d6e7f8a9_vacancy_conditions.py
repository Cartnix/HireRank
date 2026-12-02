"""Vacancy conditions: location, employment type, salary range, experience, recruiter."""

from alembic import op
import sqlalchemy as sa

revision = "b4c5d6e7f8a9"
down_revision = "a3b4c5d6e7f8"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "vacancy", sa.Column("location", sa.String(length=255), nullable=True)
    )
    op.add_column(
        "vacancy", sa.Column("employment_type", sa.String(length=50), nullable=True)
    )
    op.add_column("vacancy", sa.Column("salary_min", sa.Integer(), nullable=True))
    op.add_column("vacancy", sa.Column("salary_max", sa.Integer(), nullable=True))
    op.add_column(
        "vacancy", sa.Column("experience", sa.String(length=255), nullable=True)
    )
    op.add_column(
        "vacancy", sa.Column("recruiter", sa.String(length=255), nullable=True)
    )
    op.create_check_constraint(
        "ck_vacancy_salary_range",
        "vacancy",
        "salary_min IS NULL OR salary_max IS NULL OR salary_min <= salary_max",
    )


def downgrade():
    op.drop_constraint("ck_vacancy_salary_range", "vacancy", type_="check")
    for column in (
        "recruiter",
        "experience",
        "salary_max",
        "salary_min",
        "employment_type",
        "location",
    ):
        op.drop_column("vacancy", column)
