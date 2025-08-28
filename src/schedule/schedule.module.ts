import { Module } from '@nestjs/common';
import { ScheduleService } from './schedule.service';
import { EmailModule } from '../email/email.module';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [EmailModule, PrismaModule],
  providers: [ScheduleService],
})
export class ScheduleModule {}
