import { RoleType } from '@prisma/client';
import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class ChatDTO {
  @IsString()
  file: string;

  @IsString()
  @IsNotEmpty()
  message: string;

  @IsNumber()
  @IsNotEmpty()
  table_number: number;

  @IsString()
  @IsNotEmpty()
  user_id: string;

  role: RoleType;
}
