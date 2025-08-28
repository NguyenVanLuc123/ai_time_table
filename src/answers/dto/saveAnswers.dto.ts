import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class SaveAnswersDto {
  @IsString()
  @IsNotEmpty()
  time_tables_id: string;

  @IsNumber()
  @IsNotEmpty()
  exercises_number: number;
  @IsNumber()
  @IsNotEmpty()
  sessions_number: number;

  @IsNotEmpty()
  @IsString()
  solution: string;
}
