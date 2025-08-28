import { forwardRef, Module } from '@nestjs/common';
import { ChatService } from './chat.service';
import { ChatController } from './chat.controller';
import { OpenRouterModule } from '../open-router/open-router.module';
import { PrismaModule } from '../prisma/prisma.module';
import { ApiPistonModule } from '../api-piston/api-piston.module';
import { TimeTableModule } from '../time-table/time-table.module';
@Module({
  imports: [
    OpenRouterModule,
    PrismaModule,
    ApiPistonModule,
    forwardRef(() => TimeTableModule),
  ],
  providers: [ChatService],
  controllers: [ChatController],
  exports: [ChatService],
})
export class ChatModule {}
