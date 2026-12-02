"""Pipeline outcome stages: Russian default names plus "Принят" / "Отказ".

Existing vacancies get the same defaults as new ones so HR can move a
candidate to a final outcome. Idempotent: stages that already exist are kept.
"""

from alembic import op

revision = "c5d6e7f8a9b0"
down_revision = "b4c5d6e7f8a9"
branch_labels = None
depends_on = None

RENAMES = (
    ("Applied", "Отклик"),
    ("Screen", "Скрининг"),
    ("Interview", "Интервью"),
    ("Offer", "Оффер"),
)
OUTCOMES = ("Принят", "Отказ")


def upgrade():
    for old, new in RENAMES:
        # Skip vacancies that already have the target name (unique per vacancy only by order).
        op.execute(
            f"""
            UPDATE pipeline_stage AS s
            SET stage_name = '{new}'
            WHERE s.stage_name = '{old}'
              AND NOT EXISTS (
                SELECT 1 FROM pipeline_stage x
                WHERE x.vacancy_id = s.vacancy_id AND x.stage_name = '{new}'
              )
            """
        )
    for name in OUTCOMES:
        op.execute(
            f"""
            INSERT INTO pipeline_stage (id, tenant_id, vacancy_id, stage_name, sort_order)
            SELECT gen_random_uuid(), v.tenant_id, v.id, '{name}',
                   COALESCE((SELECT MAX(p.sort_order) FROM pipeline_stage p
                             WHERE p.vacancy_id = v.id), -1) + 1
            FROM vacancy v
            WHERE EXISTS (SELECT 1 FROM pipeline_stage p WHERE p.vacancy_id = v.id)
              AND NOT EXISTS (
                SELECT 1 FROM pipeline_stage p
                WHERE p.vacancy_id = v.id AND p.stage_name = '{name}'
              )
            """
        )


def downgrade():
    # Outcome stages may already hold candidates; removing them would cascade
    # to applications, so the data change is intentionally not reverted.
    pass
