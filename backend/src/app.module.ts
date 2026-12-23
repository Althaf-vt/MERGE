import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { SharedModule } from './shared.module';
import { UserModule } from './modules/users/users.module';
import { AdminModule } from './modules/admin/admin.module';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { CastingDirectorModule } from './modules/casting-director/casting-director.module';
import { EnvConfig } from './shared/infrastructure/config/env.config';
import { DiscoveryModule } from './modules/discovery/discovery.module';
import { ConnectionsModule } from './modules/connections/connections.module';
import { ScenePartnerModule } from './modules/scene-partner/scene-partner.module';
import { BillingModule } from './modules/billing/billing.module';
import { SystemSettingsModule } from './modules/system-settings/system-settings.module';
import { SupportModule } from './modules/support/support.module';
import { ChatModule } from './modules/chat/chat.module';
import { ReportsModule } from './modules/reports/reports.module';
import { LumenModule } from './modules/lumen/lumen.module';
import { AdminDashboardModule } from './modules/admin-dashboard/admin-dashboard.module';
import { AdminUserInspectorModule } from './modules/admin-user-inspector/admin-user-inspector.module';
import { KnowledgeChatModule } from './modules/knowledge-chat/knowledge-chat.module';
import { MaintenanceModeGuard } from './modules/system-settings/presentation/guards/maintenance-mode.guard';

@Module({
  imports: [
    // Load environment variables
    ConfigModule.forRoot({ isGlobal: true }),

    // Global MongoDB connection
    MongooseModule.forRoot(EnvConfig.database.mongoUri),

    // Global BullMQ Redis connection
    BullModule.forRoot({
      connection: {
        url: EnvConfig.redis.uri,
        lazyConnect: true,
        maxRetriesPerRequest: null,
        enableReadyCheck: false,
      },
    }),

    EventEmitterModule.forRoot(),

    // Application modules
    SharedModule,
    SystemSettingsModule,
    UserModule,
    AdminModule,
    CastingDirectorModule,
    DiscoveryModule,
    ConnectionsModule,
    ScenePartnerModule,
    BillingModule,
    SupportModule,
    ChatModule,
    ReportsModule,
    LumenModule,
    AdminDashboardModule,
    AdminUserInspectorModule,
    KnowledgeChatModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: MaintenanceModeGuard }],
})
export class AppModule {}
