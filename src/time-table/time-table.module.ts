import { forwardRef, Module } from '@nestjs/common';
import { TimeTableController } from './time-table.controller';
import { TimeTableService } from './time-table.service';
import { PrismaModule } from '../prisma/prisma.module';
import { ChatModule } from '../chat/chat.module';

@Module({
  imports: [PrismaModule, forwardRef(() => ChatModule)],
  controllers: [TimeTableController],
  providers: [TimeTableService],
  exports: [TimeTableService],
})
export class TimeTableModule {}
