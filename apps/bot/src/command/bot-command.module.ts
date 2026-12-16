import { DiscordModule } from '@discord-nestjs/core';
import { Module } from '@nestjs/common';

import { BotCommonModule } from '../common/bot-common.module';
import { AdminAssistCommand } from './admin-assist/admin-assist.command';
import { BestFriendCommand } from './friend/best-friend.command';
import { CompatCommand } from './friend/compat.command';
import { HelpCommand } from './help.command';
import { LeaderboardCommand } from './level/leaderboard.command';
import { RankCommand } from './level/rank.command';
import { MeCommand } from './me.command';
import { ProfileCommand } from './profile.command';
import { RecapCommand } from './recap.command';
import { StickyMessageDeleteCommand } from './sticky-message/sticky-message-delete.command';
import { StickyMessageListCommand } from './sticky-message/sticky-message-list.command';
import { VersionCommand } from './version.command';

/**
 * Bot 슬래시 커맨드 모듈.
 * API에서 이동된 커맨드들을 등록한다.
 */
@Module({
  imports: [DiscordModule.forFeature(), BotCommonModule],
  providers: [
    VersionCommand,
    HelpCommand,
    StickyMessageDeleteCommand,
    StickyMessageListCommand,
    // Me
    MeCommand,
    // F-VOICE-123: /profile · /프로필 (MeCommand 별칭)
    ProfileCommand,
    // Phase 5: 베스트 프렌드
    BestFriendCommand,
    // F-COPRESENCE-036: /궁합 · /ship (랜덤 궁합 카드)
    CompatCommand,
    // U9: /rank · /랭킹
    RankCommand,
    LeaderboardCommand,
    // M4/A2: /관리도우미 · /admin-assist(본 도메인 최초의 봇 read-only 진입점, 11/12)
    AdminAssistCommand,
    // ONYU-458 · F-RECAP-031: /recap · /결산 — 결산 노출 창 기간 한정 등록(12/12, 창 종료 뒤 삭제 PR — command-policy §4 · §6)
    RecapCommand,
  ],
})
export class BotCommandModule {}
