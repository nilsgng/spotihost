"""add album groups to merge album editions

Revision ID: c3d9a1e5b7f2
Revises: b7c4e2a91f3d
Create Date: 2026-12-13 21:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'c3d9a1e5b7f2'
down_revision: Union[str, Sequence[str], None] = 'b7c4e2a91f3d'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'album_groups',
        sa.Column('group_id', sa.Integer(), nullable=False),
        sa.Column('primary_album_id', sa.Integer(), nullable=True),
        sa.PrimaryKeyConstraint('group_id'),
    )

    op.add_column('albums', sa.Column('group_id', sa.Integer(), nullable=True))
    op.add_column('albums', sa.Column('group_source', sa.String(), server_default='auto', nullable=False))
    op.add_column('albums', sa.Column('grouped', sa.Boolean(), server_default=sa.false(), nullable=False))

    op.execute("INSERT INTO album_groups (group_id, primary_album_id) SELECT album_id, album_id FROM albums")
    op.execute("UPDATE albums SET group_id = album_id")
    op.execute(
        "SELECT setval(pg_get_serial_sequence('album_groups', 'group_id'), "
        "COALESCE((SELECT MAX(group_id) FROM album_groups), 0) + 1, false)"
    )

    op.alter_column('albums', 'group_id', nullable=False)
    op.create_foreign_key('fk_albums_group_id_album_groups', 'albums', 'album_groups', ['group_id'], ['group_id'])
    op.create_foreign_key(
        'fk_album_groups_primary_album_id_albums', 'album_groups', 'albums',
        ['primary_album_id'], ['album_id'], ondelete='SET NULL',
    )
    op.create_index('ix_albums_group_id', 'albums', ['group_id'])
    op.create_index('ix_album_groups_primary_album_id', 'album_groups', ['primary_album_id'])


def downgrade() -> None:
    op.drop_index('ix_album_groups_primary_album_id', table_name='album_groups')
    op.drop_index('ix_albums_group_id', table_name='albums')
    op.drop_constraint('fk_album_groups_primary_album_id_albums', 'album_groups', type_='foreignkey')
    op.drop_constraint('fk_albums_group_id_album_groups', 'albums', type_='foreignkey')
    op.drop_column('albums', 'grouped')
    op.drop_column('albums', 'group_source')
    op.drop_column('albums', 'group_id')
    op.drop_table('album_groups')
