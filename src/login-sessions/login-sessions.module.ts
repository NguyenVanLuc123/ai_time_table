import { Module } from '@nestjs/common';
import { LoginSessionsService } from './login-sessions.service';
import { LoginSessionsController } from './login-sessions.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports:[PrismaModule],
  providers: [LoginSessionsService],
  controllers: [LoginSessionsController]
})
export class LoginSessionsModule {}
