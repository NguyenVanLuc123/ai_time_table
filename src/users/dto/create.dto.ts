import { IsNotEmpty, IsString } from 'class-validator';

export class CreateDTO {
  @IsString()
  @IsNotEmpty()
  google_id: string;

  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @IsNotEmpty()
  email: string;
}
