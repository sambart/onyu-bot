/** POST /bot-api/guild-role/sync 응답. `skipped=true`면 안전 가드로 DELETED 마킹이 수행되지 않았다. */
export interface GuildRoleSyncResult {
  ok: boolean;
  upserted: number;
  markedDeleted: number;
  skipped: boolean;
  skipReason?: 'empty-role-set' | 'ratio-exceeded' | 'error';
}

/** POST /bot-api/guild-role/purge-guild 응답. 하드 삭제라 사후 검증용으로 삭제 행 수를 함께 준다. */
export interface GuildRolePurgeResult {
  ok: boolean;
  deleted: number;
}
