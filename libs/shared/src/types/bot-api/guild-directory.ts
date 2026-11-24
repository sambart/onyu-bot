/** 봇이 실제 참여 중인 길드 1개의 스냅샷(F-SUPER-ADMIN-039). icon 미설정 길드는 null. */
export interface GuildDirectoryReconcileGuild {
  id: string;
  name: string | null;
  icon: string | null;
}

/** POST /bot-api/super-admin/guild-directory/reconcile 응답. `skipped=true`면 안전 가드에 의해 비활성화가 수행되지 않았다. */
export interface GuildDirectoryReconcileResult {
  ok: boolean;
  upserted: number;
  deactivated: number;
  skipped: boolean;
  skipReason?: 'empty-guild-list' | 'ratio-exceeded' | 'error';
}
