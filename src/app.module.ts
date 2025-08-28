import { Module } from '@nestjs/common';

import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { ConfigModule } from '@nestjs/config';

import { OpenRouterModule } from './open-router/open-router.module';
import { ChatModule } from './chat/chat.module';
import { ApiPistonModule } from './api-piston/api-piston.module';
import { TimeTableModule } from './time-table/time-table.module';
import { AnswersModule } from './answers/answers.module';
import { EmailModule } from './email/email.module';
import { ScheduleModule } from './schedule/schedule.module';
import { ScheduleModule as NestScheduleModule } from '@nestjs/schedule';
import { LanguagesModule } from './languages/languages.module';
import { CalendarModule } from './calendar/calendar.module';
import { LoginSessionModule } from './socket/login-session/login-session.module';
import { SocketModule } from './socket/socket.module';
import { LoginSessionsModule } from './login-sessions/login-sessions.module';
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AuthModule,
    PrismaModule,
    UsersModule,
    OpenRouterModule,
    ChatModule,
    ApiPistonModule,
    TimeTableModule,
    AnswersModule,
    EmailModule,
    NestScheduleModule.forRoot(),
    ScheduleModule,
    LanguagesModule,
    CalendarModule,
    LoginSessionModule,
    SocketModule,
    LoginSessionsModule
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
