import { IsNotEmpty, IsString } from 'class-validator';

export class CheckAnswersDto {
  @IsString()
  @IsNotEmpty()
  answers: string;
  @IsString()
  @IsNotEmpty()
  question: string;
  @IsString()
  @IsNotEmpty()
  language: string;
}
