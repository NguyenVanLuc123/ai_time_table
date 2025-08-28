import { Injectable, NotFoundException } from "@nestjs/common";
import { createEvents, EventAttributes } from "ics";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class CalendarService {
  constructor(private readonly prisma: PrismaService) {}

  async exportTimetableToICS(
    user_id: string,
    table_number: number
  ): Promise<string> {
    const timetable = await this.prisma.time_tables.findMany({
      where: {
        user_id,
        table_number,
      },
      orderBy: {
        date: "asc",
      },
    });

    if (!timetable || timetable.length === 0) {
      throw new NotFoundException("Không tìm thấy thời khóa biểu.");
    }

    const events: EventAttributes[] = timetable.flatMap((item) => {
      const sessions = item.sessions as any[];
      if (!Array.isArray(sessions)) return [];

      return sessions.map((session): EventAttributes => {
        const date = new Date(item.date);
        const [startHour, startMinute] = session.start_time
          .split(":")
          .map(Number);
        const [endHour, endMinute] = session.end_time.split(":").map(Number);

        const start: [number, number, number, number, number] = [
          date.getFullYear(),
          date.getMonth() + 1,
          date.getDate(),
          startHour,
          startMinute,
        ];

        const end: [number, number, number, number, number] = [
          date.getFullYear(),
          date.getMonth() + 1,
          date.getDate(),
          endHour,
          endMinute,
        ];

        return {
          title: `${session.title} (${session.subject})`,
          description: `${session.description}

          Tài liệu:
          ${(session.materials as string[])?.join("\n") ?? ""}

          Bài tập:
          ${(session.exercises as string[])?.join("\n") ?? ""}`,
                    start,
          end,
          location: "Online",
          status: "CONFIRMED",
        };
      });
    });

    return new Promise((resolve, reject) => {
      createEvents(events, (error, value) => {
        if (error) {
          reject(error);
        } else {
          resolve(value); // Trả về nội dung file .ics dạng text
        }
      });
    });
  }
}
