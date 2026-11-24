/** POST /bot-api/guild-member/reconcile 응답. `skipped=true`이면 안전 가드에 의해 비활성화가 수행되지 않았다. */
export interface GuildMemberReconcileResult {
  ok: boolean;
  deactivated: number;
  skipped: boolean;
  skipReason?: 'empty-active-set' | 'ratio-exceeded' | 'error';
}
