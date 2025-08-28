import { IsNotEmpty, IsString } from 'class-validator';

export class GetSolutionDto {
  @IsString()
  @IsNotEmpty()
  question: string;
  @IsString()
  @IsNotEmpty()
  language: string;
}
