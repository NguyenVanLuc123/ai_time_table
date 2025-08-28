import { SaveAnswersDto } from './dto/saveAnswers.dto';
import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AnswersService } from './answers.service';
import { MyjwtGuard } from '../auth/guard';
@ApiTags('answers')
@ApiBearerAuth()
@UseGuards(MyjwtGuard)
@Controller('answers')
export class AnswersController {
  constructor(private answersService: AnswersService) {}

  @Post('save_answers')
  @ApiOperation({ summary: 'Lưu đáp án của người dùng' })
  @ApiBody({
    description: 'Dữ liệu cần truyền để lưu đáp án của người dùng',
    schema: {
      type: 'object',
      properties: {
        time_tables_id: {
          type: 'string',
          example: '091bed47-f780-4f92-b616-4d1dee353990',
          description: 'ID của bảng thời khóa biểu',
        },
        exercises_number: {
          type: 'number',
          example: 1,
          description: 'Số thứ tự của bài tập trong buổi học',
        },
        sessions_number: {
          type: 'number',
          example: 1,
          description: 'Số thứ tự của buổi học trong ngày',
        },
        solution: {
          type: 'string',
          example: "console.log('hello')",
          description: 'Đáp án do người dùng nhập vào (code)',
        },
      },
      required: [
        'time_tables_id',
        'exercises_number',
        'sessions_number',
        'solution',
      ],
    },
  })
  @ApiResponse({ status: 201, description: 'Lưu đáp án thành công' })
  @ApiResponse({ status: 401, description: 'Không có quyền truy cập' })
  async saveAnswers(@Body() Body: SaveAnswersDto) {
    return this.answersService.saveAnswers(Body);
  }
}
