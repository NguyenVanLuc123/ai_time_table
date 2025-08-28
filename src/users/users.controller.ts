import { GetUser } from "../auth/decorator/user.decorator";
import { MyjwtGuard } from "../auth/guard";

import { Body, Controller, Get, Post, UseGuards, Query } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiBody,
  ApiResponse,
  ApiTags,
  ApiOperation,
  ApiQuery,
} from "@nestjs/swagger";
import { users, StatusType, RoleType } from "@prisma/client";
import { UsersService } from "./users.service";
import { ChangeOccupationalDto } from "./dto/occupational.dto";
import { RolesGuard } from "../auth/guard/roles.guard";
import { PrismaService } from "../prisma/prisma.service";
import { Session } from "@/interface";
import { Roles } from "../auth/decorator";

@ApiTags("Users")
@ApiBearerAuth()
@UseGuards(MyjwtGuard, RolesGuard)
@Controller("users")
export class UsersController {
  constructor(
    private usersService: UsersService,
    private prismaService: PrismaService
  ) {}
  @Get("me")
  @ApiOperation({ summary: "lấy ra thông tin user  " })
  @ApiResponse({ status: 201, description: "User information" })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  async getUser(@GetUser() user: users): Promise<{
    status: boolean;
    message: string;
    data: users;
    timetableSubject: { table_number: number; subject: string }[];
    time_table_finished: { time_table_id: string; finished: number }[];
  }> {
    const allTimetables = await this.prismaService.time_tables.findMany({
      select: {
        id: true,
        table_number: true,
        sessions: true,
        finished: true,
      },
      where: {
        user_id: user.id,
      },
    });

    const addedTableNumbers = new Set<number>();
    const result: { table_number: number; subject: string }[] = [];

    for (const row of allTimetables) {
      if (addedTableNumbers.has(row.table_number)) continue;

      const sessions = row.sessions as unknown as Session[];

      for (const session of sessions) {
        if (session.subject) {
          result.push({
            table_number: row.table_number,
            subject: session.subject,
          });
          addedTableNumbers.add(row.table_number);
          break;
        }
      }
    }

    const time_table_finished: { time_table_id: string; finished: number }[] =
      [];
    for (const row of allTimetables) {
      time_table_finished.push({
        time_table_id: row.id,
        finished: row.finished,
      });
    }

    return {
      status: true,
      message: "user information",
      data: user,
      timetableSubject: result,
      time_table_finished,
    };
  }

  @Post("change_occupational")
  @ApiOperation({
    summary: 'sửa nghề nghiệp user hàm chỉ nhận "student" hoặc "working" ',
  })
  @ApiBody({
    schema: {
      type: "object",
      properties: {
        occupational: { type: "string", example: "working" },
      },
      required: ["occupational"],
    },
  })
  @ApiResponse({ status: 201, description: "Update successful" })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  async changeOccupationa(
    @GetUser() user: users,
    @Body() dto: ChangeOccupationalDto
  ) {
    return this.usersService.changeOccupational(
      dto.occupational,
      user.google_id ?? ""
    );
  }
  
  @Roles(RoleType.admin)
  @Post("change_status")
  @ApiOperation({
    summary: "Admin thay đổi trạng thái tài khoản người dùng",
    description:
      "API dành riêng cho admin để thay đổi trạng thái tài khoản (ví dụ: active, blocked...) và trả về thông tin tài khoản đã cập nhật (không bao gồm mật khẩu).",
  })
  @ApiQuery({
    name: "status",
    enum: StatusType,
    example: "active",
    description: "Trạng thái của tài khoản muốn thay đổi ",
  })
  @ApiQuery({
    name: "user_id",
    type: String,
    description: "id tài khoản muốn thay đổi",
  })
  @ApiResponse({ status: 201, description: "User Information" })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  async changeStatus(
    @Query("status") status: StatusType,
    @Query("user_id") user_id: string
  ) {
    return this.usersService.changeStatus(status, user_id);
  }
  @Roles(RoleType.admin)
  @Get('all_users')
   @ApiOperation({
    summary: "Admin lấy da danh sách users ",
    description:
      "API dành riêng cho admin để thay đổi trạng thái tài khoản (ví dụ: active, blocked...) và trả về thông tin tài khoản đã cập nhật (không bao gồm mật khẩu).",
  })
  @ApiResponse({ status: 201, description: "User Information" })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  async getAllusers(){
    return this.usersService.getAllUsers();
  }
}
