import { Module } from '@nestjs/common';
import { LoginSessionService } from './login-session.service';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports:[PrismaModule],
  providers: [LoginSessionService],
  exports:[LoginSessionService]
})
export class LoginSessionModule {}
