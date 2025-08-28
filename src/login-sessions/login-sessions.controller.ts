import {
  Controller,
  Get,
  Query,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { LoginSessionsService } from './login-sessions.service';

@ApiTags('LoginSessions')
@Controller('login-sessions')
export class LoginSessionsController {
  constructor(private readonly loginSessionsService: LoginSessionsService) {}

  @Get('getAll')
  @ApiOperation({ summary: 'Lấy toàn bộ thời gian online của user' })
  @ApiQuery({
    name: 'user_id',
    required: true,
    type: String,
    example: "c0dded3f-4a2a-463c-98fb-97fcfbb7a9e4",
    description: 'ID của người dùng',
  })
  @ApiResponse({
    status: 200,
    description: 'Thành công. Trả về danh sách các phiên đăng nhập của user.',
  })
  async getAllTimeOnline(
    @Query('user_id') user_id: string,
  ) {
    return this.loginSessionsService.getAllTimeOnline(user_id);
  }
}
