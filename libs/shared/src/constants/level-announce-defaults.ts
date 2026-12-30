import { defineLocaleTable } from '../helpers/locale-table';

interface LevelAnnounceStringTable {
  /** Embed 제목 */
  title: string;
  /** 기본 1줄 — 이번 레벨업 보상 역할 없음 */
  defaultLine: string;
  /** 기본 1줄 — 보상 역할 있음({role} 포함) */
  defaultLineWithRole: string;
  /** 4096 절단 접미사 — 내부 문자열이라 `{count}` 만 `interpolate()` 로 치환한다 */
  truncationSuffix: string;
  /** 공지 아래 링크 버튼 — 누른 사람 본인의 성장 탭으로 간다(ONYU-504). 가격 · 상품명을 넣지 않는다(F-SUB-028) */
  growthButtonLabel: string;
}

/**
 * 레벨업 공지 기본 문구 (F-LVL-05 개정 · F-LVL-36). 2군(pt)은 작성하지 않아 en 으로 채워진다.
 * 🔒 ko `title`/`defaultLine`/`truncationSuffix` 는 개정 전 하드코딩 공지와 바이트 동일해야 한다(회귀 고정).
 */
export const LEVEL_ANNOUNCE_STRINGS = defineLocaleTable<LevelAnnounceStringTable>({
  ko: {
    title: '🎉 레벨업',
    defaultLine: '{user}님이 레벨 {level}에 도달했습니다!',
    defaultLineWithRole: '{user}님이 레벨 {level}에 도달했습니다! 🎁 {role}',
    truncationSuffix: '…외 {count}명 레벨업',
    growthButtonLabel: '내 성장 기록 보기',
  },
  en: {
    title: '🎉 Level Up',
    defaultLine: '{user} reached level {level}!',
    defaultLineWithRole: '{user} reached level {level}! 🎁 {role}',
    truncationSuffix: '…and {count} more leveled up',
    growthButtonLabel: 'View my growth',
  },
  es: {
    title: '🎉 Subida de nivel',
    defaultLine: '¡{user} alcanzó el nivel {level}!',
    defaultLineWithRole: '¡{user} alcanzó el nivel {level}! 🎁 {role}',
    truncationSuffix: '…y {count} más subieron de nivel',
    growthButtonLabel: 'Ver mi progreso',
  },
  pt: {
    title: '🎉 Subiu de nível',
    defaultLine: '{user} alcançou o nível {level}!',
    defaultLineWithRole: '{user} alcançou o nível {level}! 🎁 {role}',
    truncationSuffix: '…e mais {count} subiram de nível',
    growthButtonLabel: 'Ver meu progresso',
  },
  ja: {
    title: '🎉 レベルアップ',
    defaultLine: '{user}がレベル{level}に到達しました！',
    defaultLineWithRole: '{user}がレベル{level}に到達しました！ 🎁 {role}',
    truncationSuffix: '…他{count}名がレベルアップ',
    growthButtonLabel: '自分の成長記録を見る',
  },
});
