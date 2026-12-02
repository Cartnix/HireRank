"""Persist AI candidate evaluations per vacancy (ranking)."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "a3b4c5d6e7f8"
down_revision = "a0b1c2d3e4f5"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "candidate_evaluation",
        sa.Column("candidate_id", sa.Uuid(), nullable=False),
        sa.Column("vacancy_id", sa.Uuid(), nullable=False),
        sa.Column("tenant_id", sa.Uuid(), nullable=False),
        sa.Column("match_score", sa.Integer(), nullable=False),
        sa.Column("result", postgresql.JSONB(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["candidate_id"], ["candidate.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["vacancy_id"], ["vacancy.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["tenant_id"], ["tenant.id"], ondelete="CASCADE"),
        sa.CheckConstraint(
            "match_score >= 0 AND match_score <= 100", name="ck_evaluation_score"
        ),
        sa.PrimaryKeyConstraint("candidate_id", "vacancy_id"),
    )
    op.create_index(
        "ix_candidate_evaluation_tenant_id", "candidate_evaluation", ["tenant_id"]
    )
    op.execute("ALTER TABLE candidate_evaluation ENABLE ROW LEVEL SECURITY")
    op.execute("ALTER TABLE candidate_evaluation FORCE ROW LEVEL SECURITY")
    op.execute(
        "CREATE POLICY tenant_isolation_policy ON candidate_evaluation USING (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::uuid) WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::uuid)"
    )
    op.execute(
        "GRANT SELECT, INSERT, UPDATE, DELETE ON candidate_evaluation TO hirerank_app"
    )


def downgrade():
    op.drop_table("candidate_evaluation")
