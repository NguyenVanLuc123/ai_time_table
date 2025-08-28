import { Body, Controller, Get, Post ,Delete,Param,ParseIntPipe,Query,UseGuards} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse, ApiTags,ApiParam,ApiQuery,ApiBearerAuth } from '@nestjs/swagger';
import { LanguagesService } from './languages.service';
import { MyjwtGuard } from '../auth/guard';
import { RolesGuard } from '../auth/guard/roles.guard';
import { Roles} from '../auth/decorator';
import { RoleType } from '@prisma/client';
@ApiTags('languages')
@ApiBearerAuth()
@UseGuards(MyjwtGuard, RolesGuard)
@Controller('languages')
export class LanguagesController {
  constructor(private languagesService: LanguagesService) {}
  @Get('getall')
  @ApiOperation({ summary: 'Lấy ra toàn bộ ngôn ngữ (có phân trang)' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1, description: 'Trang hiện tại (mặc định là 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10, description: 'Số bản ghi mỗi trang (mặc định là 5)' })
  @ApiResponse({ status: 200, description: 'Get successful!' })
  async getLanguages(
    @Query('page') page: string,
    @Query('limit') limit: string,
  ) {
    const pageNumber = parseInt(page) || 1;
    const limitNumber = parseInt(limit) || 5;

    return this.languagesService.getAll(pageNumber, limitNumber);
  }
  @Roles(RoleType.admin)
  @Post('crate')
  @ApiOperation({ summary: 'Client gửi lên language muốn tạo thêm chỉ dành cho admin ! ' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        language: { type: 'string', example: 'C#' },
      },
      required: ['language'],
    },
  })
  @ApiResponse({ status: 201, description: 'Update successful' })
  async createlanguage(@Body('language') language: string) {
    return this.languagesService.addLanguages(language);
  }

  @Roles(RoleType.admin)
  @Delete('delete/:id')
  @ApiOperation({ summary: 'xóa languages theo ID chỉ dành cho admin !' })
  @ApiParam({ name: 'id', type: Number, example: 1, description: 'xóa languages theo ID' })
  @ApiResponse({
    status: 200,
    description: 'Language deleted successfully',
    schema: {
      example: {
        status: true,
        message: 'deleted language successful',
        data: {
          id: 1,
          name: 'English',
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z'
        }
      }
    }
  })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async deleteLanguage(@Param('id', ParseIntPipe) id: number) {
    return await this.languagesService.deleteLanguages(id);
  }

}
