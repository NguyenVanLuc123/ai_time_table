import { GetUser } from '../auth/decorator';
import { ChatService } from '../chat/chat.service';
import { TimeTableResponse } from '../interface';
import {
  Body,
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { users } from '@prisma/client';
import { TimeTableService } from './time-table.service';
import { MyjwtGuard } from '../auth/guard';

@ApiTags('TimeTables')
@ApiBearerAuth()
@UseGuards(MyjwtGuard)
@Controller('time_table')
export class TimeTableController {
  constructor(
    private timeTableService: TimeTableService,
    private chatService: ChatService,
  ) {}
  @Post('save_timeTable')
  @ApiOperation({
    summary:
      'lưu thời khóa biểu cần chuyền nên table_number (bảng hiện tại mà muốn lưu  ) ',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        table_number: { type: 'number', example: 1 },
      },
      required: ['table_number'],
    },
  })
  @ApiResponse({ status: 201, description: 'save successful' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async saveTimeTable(
    @GetUser() user: users,
    @Body('table_number') table_number: number,
  ) {
    const chatResponse = await this.chatService.findChatResponse(
      user.id,
      table_number,
    );
    if (!chatResponse) {
      throw new HttpException(
        {
          status: false,
          message: 'You have no timetable',
        },
        HttpStatus.BAD_REQUEST,
      );
    }
    const data = JSON.parse(chatResponse?.content || '') as TimeTableResponse;

    return this.timeTableService.savetime_tables(
      { time_table: data.time_table || [] },
      user.id,
      table_number,
      user.role,
    );
  }

  @Get('get_time_tables/:table_number')
  @ApiOperation({
    summary: 'lấy ra thời khóa biểu đã lưu chuyền nên table_number ',
  })
  @ApiParam({
    name: 'table_number',
    type: Number,
    description: 'number của bảng muốn lấy ',
  })
  @ApiResponse({ status: 201, description: 'Update successful' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getTimeTable(
    @GetUser() user: users,
    @Param('table_number', ParseIntPipe) table_number: number,
  ) {
    return this.timeTableService.getTime_table(user.id, table_number);
  }

  @Post('update_featured')
  @ApiOperation({
    summary: 'Đánh dấu bảng thời khóa biểu là nổi bật (isFeatured = true)',
  })
  @ApiQuery({ name: 'table_number', type: Number, required: true, example: 2 })
  async updateFeatured(
    @GetUser() user: users,
    @Query('table_number') table_number: number,
  ) {
    return this.timeTableService.updateFeatured(user.id, table_number);
  }

  @Get('get_featured')
  @ApiOperation({ summary: 'Lấy tất cả bảng thời khóa biểu nổi bật của user' })
  async getIsFeatured(@GetUser() user: users) {
    return this.timeTableService.getIsFeatured(user.id);
  }


  @Get('statistics')
  @ApiOperation({ summary: 'Thống kê tiến độ bảng thời khóa biểu theo user_id' })
  @ApiResponse({
    status: 200,
    description: 'Trả về thống kê theo từng table_number',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          table_number: { type: 'number', example: 1 },
          completed: { type: 'number', example: 1 },
          total_completed: { type: 'number', example: 5 },
          total_exercise: { type: 'number', example: 18 },
        },
      },
    },
  })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async getTimeTableStatistics(
     @GetUser() user: users
  ) {
   return this.timeTableService.timeTableStatistics(user.id);
  }


  // @Post('change-date')
  // @ApiOperation({ summary: 'Cập nhật ngày mới cho time_table' })
  // @ApiBody({ type: ChangeTimeTableDto })
  // @ApiResponse({
  //   status: 200,
  //   description: 'Cập nhật thành công',
  //   type: Object,
  // })
  // @ApiResponse({ status: 400, description: 'Dữ liệu đầu vào không hợp lệ' })
  // @ApiResponse({ status: 500, description: 'Lỗi server' })
  // async changeDate(@Body() dto: ChangeTimeTableDto, @GetUser() user: users) {
  //   const date = new Date(dto.date);
  //   return this.timeTableService.changeTime_tables(
  //     dto.time_table_id,
  //     date,
  //     dto.table_number,
  //     user.id,
  //   );
  // }
}
