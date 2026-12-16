import { ReflectMetadataProvider } from '@discord-nestjs/core';
import { ChannelType } from 'discord.js';
import { describe, expect, it } from 'vitest';

import { StickyMessageDeleteDto } from './sticky-message-delete.dto';

describe('StickyMessageDeleteDto — 채널 옵션 타입', () => {
  it('텍스트 채널과 공지 채널을 고를 수 있다 (ONYU-480 — 웹이 공지 채널 저장을 허용한다)', () => {
    const channelTypes = new ReflectMetadataProvider().getChannelDecoratorMetadata(
      StickyMessageDeleteDto,
      'channel',
    );

    expect(channelTypes).toEqual([ChannelType.GuildText, ChannelType.GuildAnnouncement]);
  });
});
