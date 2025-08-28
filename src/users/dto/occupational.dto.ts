// dto/change-occupational.dto.ts
import { IsEnum } from 'class-validator';
import { OccupationalType } from '@prisma/client';

export class ChangeOccupationalDto {
  @IsEnum(OccupationalType)
  occupational: OccupationalType;
}
