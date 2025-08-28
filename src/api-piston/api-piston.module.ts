import { Module } from '@nestjs/common';
import { ApiPistonService } from './api-piston.service';
import { ApiPistonController } from './api-piston.controller';

@Module({
  providers: [ApiPistonService],
  controllers: [ApiPistonController],
  exports: [ApiPistonService],
})
export class ApiPistonModule {}
