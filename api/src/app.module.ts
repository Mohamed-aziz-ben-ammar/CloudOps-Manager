
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';

import { UsersModule } from './modules/users/users.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { ServersModule } from './modules/servers/servers.module.js';

import { ApplicationsModule } from './modules/applications/applications.module.js';
import { ProjectsModule } from './modules/projects/projects.module.js';
import { EnvironmentsModule } from './modules/environments/environments.module.js';
import { TeamAssignmentsModule } from './modules/team-assignments/team-assignments.module.js';

import { MetricsModule } from './modules/metrics/metrics.module.js';
import { AlertsModule } from './modules/alerts/alerts.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    UsersModule,
    AuthModule,
    ServersModule,
    ApplicationsModule,
    ProjectsModule,
    EnvironmentsModule,
    TeamAssignmentsModule,
    MetricsModule,
    AlertsModule,
    DashboardModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
