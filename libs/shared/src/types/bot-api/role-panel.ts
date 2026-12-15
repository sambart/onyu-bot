import type { SupportedLocale } from '../../constants/locale';

export interface BotRolePanelConfigDto {
  panelId: number;
  buttons: Array<{
    buttonId: number;
    roleIds: string[];
    mode: 'GRANT' | 'TOGGLE' | 'EXCLUSIVE';
    exclusiveGroupKey: string | null;
    localeTag: SupportedLocale | null;
  }>;
}
