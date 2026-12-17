"""create signup otp requests

Revision ID: bed47935328b
Revises: 746550a9e32e
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = 'bed47935328b'
down_revision: Union[str, Sequence[str], None] = '746550a9e32e'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'signup_otp_requests',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('full_name', sa.String(length=100), nullable=False),
        sa.Column('email', sa.String(length=255), nullable=False),
        sa.Column('password_hash', sa.String(length=255), nullable=False),
        sa.Column('otp_hash', sa.String(length=255), nullable=False),
        sa.Column('otp_expires_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('otp_attempts', sa.Integer(), nullable=False),
        sa.Column('otp_last_sent_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True),
                  server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(
        'ix_signup_otp_requests_email',
        'signup_otp_requests', ['email'], unique=True
    )
    op.create_index(
        'ix_signup_otp_requests_id',
        'signup_otp_requests', ['id'], unique=False
    )


def downgrade() -> None:
    op.drop_index('ix_signup_otp_requests_id', table_name='signup_otp_requests')
    op.drop_index('ix_signup_otp_requests_email', table_name='signup_otp_requests')
    op.drop_table('signup_otp_requests')
