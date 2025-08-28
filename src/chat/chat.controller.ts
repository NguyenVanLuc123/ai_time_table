// src/chat/chat.controller.ts
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ChatService } from '../chat/chat.service';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { MyjwtGuard } from '../auth/guard';
import { GetUser } from '../auth/decorator';
import { users } from '@prisma/client';
import { CheckAnswersDto } from './dto/checkAnswers.dto';
import { GetSolutionDto } from './dto/getSolution.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Express } from 'express';
import { ChatDTO } from './dto';
import { StreamSchuduleDTO } from './dto/streamSchedule.dto';

@ApiTags('ChatsAPI')
@ApiBearerAuth()
@UseGuards(MyjwtGuard)
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) { }

  @Post('api_time_table')
  @ApiOperation({
    summary:
      'API tạo thời khóa biểu học tập dựa trên yêu cầu người dùng , bắt buộc phải truyền lên message và table_number mới tạo table_number luôn bằng 1  ',
  })
  @ApiResponse({
    status: 201,
    description: 'Trả về thời khóa biểu đã được sắp xếp hợp lý',
  })
  @ApiResponse({ status: 401, description: 'Không có quyền truy cập' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Truyền vào nội dung yêu cầu và file lịch bận (nếu có)',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          description: `Mô tả mong muốn học tập, ví dụ: học môn gì, thời gian bao lâu, số buổi mỗi tuần...
        Ví dụ: "Tôi muốn học môn Lập trình Python trong vòng 1 tháng, mỗi tuần 2 buổi, mỗi buổi 90 phút."`,
          example:
            'Tôi muốn học môn Lập trình Python trong vòng 1 tháng, mỗi tuần 2 buổi, mỗi buổi 90 phút',
        },
        table_number: {
          type: 'number',
          description: `Bạn cần chuyền lên Số bảng muốn thay đổi lịch role: silver_user thì chỉ có một bảng nên table=1`,
          example: 1,
        },
        file: {
          type: 'string',
          format: 'binary',
          description: `File lịch cá nhân định dạng .ics để hệ thống biết thời gian bạn bận. 
        Hệ thống sẽ không sắp xếp lịch học vào những khung giờ bạn đã bận.`,
        },
      },
      required: ['message', 'table_number'],
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(), // ⬅️ Không lưu vào ổ đĩa, chỉ lưu RAM
      limits: { fileSize: 5 * 1024 * 1024 }, // Giới hạn 5MB (có thể tăng nếu cần)
    }),
  )
  async streamSchedule(
    @Body() Body: StreamSchuduleDTO,
    @GetUser() user: users,
    @UploadedFile() file: Express.Multer.File,
  ) {
    const { message, table_number } = Body;
    let fileContent = '';
    if (file?.buffer) {
      fileContent = file.buffer.toString('utf8');
    }
    if (!message || message.trim() === '') {
      throw new BadRequestException('Trường "message" là bắt buộc.');
    }

    const numberTable =
      typeof table_number === 'string' ? parseInt(table_number) : table_number;
    const chatDto: ChatDTO = {
      file: fileContent,
      message,
      table_number: numberTable,
      user_id: user.id,
      role: user.role,
    };
    return await this.chatService.ChatResponseToClient(chatDto);
  }

  @Get('chat_messager/:table_number')
  @ApiOperation({
    summary: 'trả về thông nội dung toàn bộ đoạn chat theo table_number ',
  })
  @ApiParam({
    name: 'table_number',
    type: Number,
    example: 1,
    description: 'number của bảng muốn lấy nội dung chat ',
  })
  @ApiResponse({ status: 201, description: 'TimeTable Information' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getchatMessage(
    @GetUser() user: users,
    @Param('table_number', ParseIntPipe) table_number: number,
  ) {
    return this.chatService.returnChatContent(user.id, table_number);
  }

  @Get('chat_time_table/:table_number')
  @ApiOperation({ summary: 'trả về dữ liệu time_table từ chat gemini  ' })
  @ApiParam({
    name: 'table_number',
    type: Number,
    example: 1,
    description: 'number của bảng muốn lấy  ',
  })
  @ApiResponse({ status: 201, description: 'TimeTable Information' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getchatTimeTable(
    @GetUser() user: users,
    @Param('table_number', ParseIntPipe) table_number: number,
  ) {
    return this.chatService.getChatTimeTable(user.id, table_number);
  }

  @Post('check_answers')
  @ApiOperation({
    summary:
      'Kiểm tra đáp án của người dùng người dùng cần truyền lên language,question,answers',
  })
  @ApiResponse({
    status: 201,
    description: 'Trả về true nếu đáp án đúng, false nếu sai',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiBody({
    description:
      'Người dùng truyền vào ngôn ngữ lập trình, đề bài và đáp án cần kiểm tra',
    schema: {
      type: 'object',
      properties: {
        language: {
          type: 'string',
          example: 'java',
          description:
            'Ngôn ngữ lập trình mà người dùng sử dụng (ví dụ: java, python, js...)',
        },
        question: {
          type: 'string',
          example:
            'Viết một hàm trong Java để sắp xếp một mảng số nguyên theo thứ tự tăng dần và in ra kết quả.',
          description: 'Câu hỏi/lệnh bài tập mà người dùng cần giải',
        },
        answers: {
          type: 'string',
          example: '// Code Java của bạn ở đây',
          description:
            'Đoạn mã code mà người dùng viết để trả lời câu hỏi trên',
        },
      },
      required: ['language', 'question', 'answers'],
    },
    examples: {
      correctAnswer: {
        summary: 'Đáp án đúng',
        value: {
          language: 'java',
          question:
            'Viết một hàm trong Java để sắp xếp một mảng số nguyên theo thứ tự tăng dần và in ra kết quả.',
          answers: `public class SortArray {
              public static int[] sortArray(int[] arr) {
                int n = arr.length;
                for (int i = 0; i < n - 1; i++) {
                  for (int j = 0; j < n - i - 1; j++) {
                    if (arr[j] > arr[j + 1]) {
                      int temp = arr[j];
                      arr[j] = arr[j + 1];
                      arr[j + 1] = temp;
                    }
                  }
                }
                return arr;
              }

              public static void main(String[] args) {
                int[] numbers = {5, 3, 8, 1, 2};
                int[] sorted = sortArray(numbers);
                for (int num : sorted) {
                  System.out.print(num + " ");
                }
              }
            }`,
        },
      },
      wrongAnswer: {
        summary: 'Đáp án sai',
        value: {
          language: 'java',
          question:
            'Viết một hàm trong Java để sắp xếp một mảng số nguyên theo thứ tự tăng dần và in ra kết quả.',
          answers: `public class SortArray {
              public static int[] sortArray(int[] arr) {
                int n = arr.length;
                for (int i = 0; i < n; i++) {
                  if (arr[i] > arr[n - 1]) {
                    int temp = arr[i];
                    arr[i] = arr[n - 1];
                    arr[n - 1] = temp;
                  }
                }
                return arr;
              }

              public static void main(String[] args) {
                int[] numbers = {5, 3, 8, 1, 2};
                int[] sorted = sortArray(numbers);
                for (int num : sorted) {
                  System.out.print(num + " ");
                }
              }
            }`,
        },
      },
    },
  })
  async get_exercise_answers(@Body() body: CheckAnswersDto) {
    const { answers, question, language } = body;
    return this.chatService.checkAnswers(answers, question, language);
  }

  @Post('get_Solution')
  @ApiOperation({
    summary:
      'Trả về đáp án của bài tập người dùng cần truyền lên language,question',
  })
  @ApiBody({
    description:
      'Người dùng cần truyền vào ngôn ngữ lập trình và đề bài để hệ thống trả về đáp án tương ứng.',
    schema: {
      type: 'object',
      properties: {
        language: {
          type: 'string',
          example: 'java',
          description:
            'Ngôn ngữ lập trình của bài tập (ví dụ: java, python, javascript)',
        },
        question: {
          type: 'string',
          example: 'Viết đoạn code tìm số nguyên tố nhỏ nhất trong mảng',
          description: 'Nội dung bài tập mà người dùng cần lời giải',
        },
      },
      required: ['language', 'question'],
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Trả về đáp án phù hợp với đề bài và ngôn ngữ lập trình',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getSolution(@Body() Body: GetSolutionDto) {
    const { language, question } = Body;
    return this.chatService.findSolution(language, question);
  }

  @Delete('delete_chat_response/:table_number')
  @ApiOperation({ summary: 'Xóa lịch sử chat và messager ' })
  @ApiParam({
    name: 'table_number',
    type: Number,
    example: 1,
    description: 'number của bảng muốn xóa ',
  })
  @ApiResponse({ status: 201, description: 'TimeTable Information' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async deleteChatResponse(
    @GetUser() user: users,
    @Param('table_number', ParseIntPipe) table_number: number,
  ) {
    return this.chatService.DeleteChatResponse(user.id, table_number);
  }

  @Get('ask_content')
  @ApiOperation({
    summary: 'trả về nội dung môn học bạn muốn tìm kiếm ',
  })
  @ApiQuery({
    name: 'time_table_id',
    type: 'string',
    example: '0e777122-5fb4-497a-a203-faac907f8ab0',
    description: 'gửi lên nội dung bạn muốn tìm kiếm ',
  })
  @ApiResponse({ status: 201, description: 'TimeTable Information' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async ask_content(@Query('time_table_id') time_table_id: string) {
    return this.chatService.askContent(time_table_id);
  }
}
