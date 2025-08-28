import { Type } from 'class-transformer';
import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class StreamSchuduleDTO {
  @IsString()
  @IsNotEmpty()
  message: string;

  @Type(() => Number)
  @IsNumber()
  @IsNotEmpty()
  table_number: number;

  @IsOptional()
  file?: any;
}
