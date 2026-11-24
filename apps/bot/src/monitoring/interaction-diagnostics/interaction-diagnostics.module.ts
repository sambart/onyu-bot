import { DiscordModule } from '@discord-nestjs/core';
import { Module } from '@nestjs/common';

import { GatewayLifecycleListener } from './gateway-lifecycle.listener';
import { InteractionDiagnosticsListener } from './interaction-diagnostics.listener';
import { MemberCacheMetricsListener } from './member-cache-metrics.listener';

@Module({
  imports: [DiscordModule.forFeature()],
  providers: [InteractionDiagnosticsListener, GatewayLifecycleListener, MemberCacheMetricsListener],
})
export class InteractionDiagnosticsModule {}
