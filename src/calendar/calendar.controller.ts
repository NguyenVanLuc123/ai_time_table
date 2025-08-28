import {
  Controller,
  Get,
  Query,
  Res,
  ParseIntPipe,UseGuards
} from '@nestjs/common';
import { CalendarService } from './calendar.service';
import { Response } from 'express';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiOkResponse,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { GetUser } from '../auth/decorator';
import { users } from '@prisma/client';
import { MyjwtGuard } from '../auth/guard';
@ApiTags('Lịch học')
@ApiBearerAuth()
@UseGuards(MyjwtGuard)
@Controller('calendar')
export class CalendarController {
  constructor(private readonly calendarService: CalendarService) {}

  @Get('export')
  @ApiOperation({ summary: 'Xuất thời khóa biểu dưới dạng file .ics (iCalendar)' })
  @ApiQuery({ name: 'table_number', type: Number, required: true, example: 1, description: 'Số bảng thời khóa biểu' })
  @ApiOkResponse({ description: 'Trả về file .ics để tải xuống' })
  async exportICS(
    @GetUser() user:users,
    @Query('table_number', ParseIntPipe) table_number: number,
    @Res() res: Response,
  ) {
    const icsContent = await this.calendarService.exportTimetableToICS(user.id, table_number);

    res.setHeader('Content-Type', 'text/calendar');
    res.setHeader('Content-Disposition', `attachment; filename="timetable_${user.id}_${table_number}.ics"`);
    res.send(icsContent); // ✅ gửi nội dung .ics về trình duyệt
  }
}
