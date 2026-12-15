import type { SupportedLocale } from '../../constants/locale';

/** POST /bot-api/locale/guild/:guildId/auto 응답 — `locale` 은 저장했을 때만 값 */
export interface GuildLocaleAutoSaveResponse {
  saved: boolean;
  locale: SupportedLocale | null;
  reason: 'saved' | 'not_signal' | 'already_set';
}
