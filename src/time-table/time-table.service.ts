import { PrismaService } from "../prisma/prisma.service";
import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  HttpException,
} from "@nestjs/common";
import { Prisma, RoleType, time_tables } from "@prisma/client";
import { Session, time_table, TimeTableDay } from "../interface";

interface TimeTablesData {
  time_table: TimeTableDay[];
}

@Injectable()
export class TimeTableService {
  constructor(private prismaService: PrismaService) {}

  async savetime_tables(
    time_tables: TimeTablesData,
    user_id: string,
    table_number: number,
    role: RoleType
  ): Promise<{ status: boolean; message: string }> {
    try {
      const time_table = await this.prismaService.time_tables.findFirst({
        where: {
          table_number,
          user_id,
        },
      });

      const records = time_tables.time_table; // ✅ Lấy đúng mảng TimeTableRecord
      await this.prismaService.$transaction(
        async (prisma) => {
          if (!time_table) {
            const max_Table_number = await prisma.time_tables.findFirst({
              where: { user_id },
              orderBy: { table_number: "desc" },
              select: { table_number: true },
            });

            if (
              role !== "gold_user" &&
              (max_Table_number?.table_number ?? 0) >= 2
            ) {
              throw new ForbiddenException(
                "Tài khoản của bạn không có quyền lưu thêm thời khóa biểu"
              );
            }

            for (const record of records) {
              await prisma.time_tables.create({
                data: {
                  period: record.period,
                  week: record.week,
                  date: new Date(record.date),
                  dayLabel: record.day_label,
                  sessions: record.sessions as unknown as Prisma.InputJsonValue,
                  table_number: (max_Table_number?.table_number ?? 0) + 1,
                  user_id: user_id,
                },
              });
            }
          } else {
            await prisma.time_tables.deleteMany({
              where: {
                user_id,
                table_number,
              },
            });

            for (const record of records) {
              await prisma.time_tables.create({
                data: {
                  period: record.period,
                  week: record.week,
                  date: new Date(record.date),
                  dayLabel: record.day_label,
                  sessions: record.sessions as unknown as Prisma.InputJsonValue,
                  table_number: table_number,
                  user_id: user_id,
                },
              });
            }
          }

          const updated = await prisma.chat_responses.update({
            data: { isSave: true },
            where: {
              table_number_user_id: {
                user_id,
                table_number,
              },
            },
          });

          await prisma.user_messengers.updateMany({
            data: { isSave: true },
            where: { user_id, chat_response_id: updated.id },
          });
        },
        {
          timeout: 30000,
          maxWait: 5000,
        }
      );

      return {
        status: true,
        message: "Save time_tables Successful",
      };
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async getTime_table(
    user_id: string,
    table_number: number
  ): Promise<{ status: boolean; message: string; data: time_tables[] }> {
    try {
      const time_table = await this.prismaService.time_tables.findMany({
        where: {
          table_number,
          user_id,
        },
      });

      if (time_table.length == 0) {
        throw new NotFoundException("không tìm thấy bảng ");
      }

      return {
        status: true,
        message: "Get TimeTables succsessful ",
        data: time_table,
      };
    } catch (error) {
      console.log(error);
      throw error;
    }
  }

  async updateFeatured(
    user_id: string,
    table_number: number
  ): Promise<{ status: boolean; message: string }> {
    try {
      const time_table = await this.prismaService.time_tables.findMany({
        where: {
          user_id,
          table_number,
        },
      });
      if (time_table.length == 0) {
        throw new NotFoundException("timetables does not exist");
      }
      await this.prismaService.time_tables.updateMany({
        data: {
          isFeatured: true,
        },
        where: {
          user_id,
          table_number,
        },
      });
      return {
        status: true,
        message: "update Featured successful !",
      };
    } catch (error) {
      console.log(error);
      if (error instanceof HttpException) {
        throw error;
      }

      // Còn lại là lỗi hệ thống
      throw new InternalServerErrorException("InternalServerError");
    }
  }

  async getIsFeatured(
    user_id: string
  ): Promise<{ status: boolean; message: string; data: time_table[] }> {
    try {
      const TimeTableIsFeatured = await this.prismaService.time_tables.findMany(
        {
          where: {
            user_id,
            isFeatured: true,
          },
        }
      );
      const fixedData = TimeTableIsFeatured.map((table) => ({
        ...table,
        sessions: table.sessions as unknown as Session[], // ép kiểu
      }));

      return {
        status: true,
        message: "get TimeTable IsFeatured successful",
        data: fixedData,
      };
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException("InternalServerError");
    }
  }

  async timeTableStatistics(user_id: string): Promise<{
    status: boolean;
    message: string;
    data: {
      table_number: number;
      completed: number;
      total_completed: number;
    }[];
  }> {
    try {
      const time_table = await this.prismaService.time_tables.findMany({
        where: { user_id },
        select: {
          table_number: true,
          finished: true,
          sessions: true,
        },
      });
      // nhóm các bản gi có cùng table_number vào ví dụ
      type TimeTableRecord = {
        table_number: number;
        finished: number;
        sessions: Session[];
      };
      const grouped = new Map<number, TimeTableRecord[]>();
      for (const item of time_table) {
        const key = item.table_number;

        const sessions = item.sessions as unknown as Session[];

        const record: TimeTableRecord = {
          table_number: item.table_number,
          finished: item.finished,
          sessions,
        };

        if (!grouped.has(key)) {
          grouped.set(key, []);
        }
        grouped.get(key)!.push(record);
      }
      const result: {
        table_number: number;
        completed: number;
        total_completed: number;
        total_exercise: number;
      }[] = [];

      //lặ qua từng key và value trong group<map>
      for (const [table_number, records] of grouped.entries()) {
        let isFullyCompleted = true;
        let total_completed = 0;
        let total_exercise = 0;
        for (const record of records) {
          const session = record.sessions?.[0];
          const totalExercises = session?.exercises?.length;

          total_completed += record.finished;
          total_exercise += totalExercises;
          if (record.finished < totalExercises) {
            isFullyCompleted = false;
          }
        }

        result.push({
          table_number,
          completed: isFullyCompleted ? 1 : 0,
          total_completed,
          total_exercise,
        });
      }

      return {
        status: true,
        message: "get TimeTableStatics successful ",
        data: result,
      };
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException("InternalServerError");
    }
  }
}
