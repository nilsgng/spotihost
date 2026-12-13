"""add songs to group track versions

Revision ID: b7c4e2a91f3d
Revises: 26083fa22d2a
Create Date: 2026-12-13 20:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'b7c4e2a91f3d'
down_revision: Union[str, Sequence[str], None] = '26083fa22d2a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'songs',
        sa.Column('song_id', sa.Integer(), nullable=False),
        sa.Column('primary_track_id', sa.Integer(), nullable=True),
        sa.PrimaryKeyConstraint('song_id'),
    )

    op.add_column('tracks', sa.Column('song_id', sa.Integer(), nullable=True))
    op.add_column('tracks', sa.Column('isrc', sa.String(), nullable=True))
    op.add_column('tracks', sa.Column('isrc_checked', sa.Boolean(), server_default=sa.false(), nullable=False))
    op.add_column('tracks', sa.Column('song_source', sa.String(), server_default='auto', nullable=False))
    op.add_column('tracks', sa.Column('grouped', sa.Boolean(), server_default=sa.false(), nullable=False))

    op.execute("INSERT INTO songs (song_id, primary_track_id) SELECT track_id, track_id FROM tracks")
    op.execute("UPDATE tracks SET song_id = track_id")
    op.execute(
        "SELECT setval(pg_get_serial_sequence('songs', 'song_id'), "
        "COALESCE((SELECT MAX(song_id) FROM songs), 0) + 1, false)"
    )

    op.alter_column('tracks', 'song_id', nullable=False)
    op.create_foreign_key('fk_tracks_song_id_songs', 'tracks', 'songs', ['song_id'], ['song_id'])
    op.create_foreign_key(
        'fk_songs_primary_track_id_tracks', 'songs', 'tracks',
        ['primary_track_id'], ['track_id'], ondelete='SET NULL',
    )
    op.create_index('ix_tracks_song_id', 'tracks', ['song_id'])
    op.create_index('ix_tracks_isrc', 'tracks', ['isrc'])
    op.create_index('ix_songs_primary_track_id', 'songs', ['primary_track_id'])


def downgrade() -> None:
    op.drop_index('ix_songs_primary_track_id', table_name='songs')
    op.drop_index('ix_tracks_isrc', table_name='tracks')
    op.drop_index('ix_tracks_song_id', table_name='tracks')
    op.drop_constraint('fk_songs_primary_track_id_tracks', 'songs', type_='foreignkey')
    op.drop_constraint('fk_tracks_song_id_songs', 'tracks', type_='foreignkey')
    op.drop_column('tracks', 'grouped')
    op.drop_column('tracks', 'song_source')
    op.drop_column('tracks', 'isrc_checked')
    op.drop_column('tracks', 'isrc')
    op.drop_column('tracks', 'song_id')
    op.drop_table('songs')
