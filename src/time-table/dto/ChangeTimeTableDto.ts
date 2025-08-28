import { IsDateString, IsNumber, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ChangeTimeTableDto {
  @ApiProperty({
    example: 'f6e7db25-55c2-4ec2-b6c9-e7bd6bb83f3e',
    description: 'ID của time_table',
  })
  @IsUUID()
  time_table_id: string;

  @ApiProperty({
    example: '2025-06-25',
    description: 'Ngày mới cho time_table (YYYY-MM-DD)',
  })
  @IsDateString()
  date: string; // sẽ parse sang Date trong controller

  @ApiProperty({
    example: 1,
    description: 'Số bảng thời khóa biểu cần lọc lại sau khi cập nhật',
  })
  @IsNumber()
  table_number: number;
}
