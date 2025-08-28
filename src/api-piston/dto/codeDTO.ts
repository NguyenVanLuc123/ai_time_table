import { IsNotEmpty, IsString } from 'class-validator';

export class CodeDTO {
  @IsString()
  @IsNotEmpty()
  language: string;

  @IsString()
  @IsNotEmpty()
  code: string;
}
