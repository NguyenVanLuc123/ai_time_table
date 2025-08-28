import { Session } from "@/interface";
import { EmailService } from "../email/email.service";
import { PrismaService } from "../prisma/prisma.service";
import { Injectable } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import dayjs from "dayjs";

@Injectable()
export class ScheduleService {
  constructor(
    private prismaService: PrismaService,
    private emailService: EmailService
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handleScheduleReminder() {
    const now = dayjs();
    const targetTime = now.add(5, "minute");

    const timeTables = await this.prismaService.time_tables.findMany({
      where: { finished: 0 },
    });

    const emailTasks: Promise<void>[] = [];

    if (timeTables) {
      for (const table of timeTables) {
        const sessionDate = dayjs(table.date);
        const sessions = table.sessions as unknown as Session[];

        for (const session of sessions) {
          const [hour, minute] = session.start_time.split(":").map(Number);

          const sessionStartTime = sessionDate.hour(hour).minute(minute);

          // ✅ So sánh ngày, giờ, phút — không so sánh giây/mili-giây
          const isSameDate =
            sessionStartTime.format("YYYY-MM-DD") ===
            targetTime.format("YYYY-MM-DD");
          const isSameHour = sessionStartTime.hour() === targetTime.hour();
          const isSameMinute =
            sessionStartTime.minute() === targetTime.minute();

          if (isSameDate && isSameHour && isSameMinute) {
            const user = await this.prismaService.users.findUnique({
              where: { id: table.user_id },
            });
            console.log(user);
            if (user?.email) {
              emailTasks.push(
                this.emailService.sendMail(
                user.email,
                `⏰ Study Reminder: ${session.subject}`,
                `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px; background-color: #f9f9f9;">
                  <h2 style="color: #2c3e50;">⏰ Upcoming Study Session</h2>
                  <p>Hello <strong>${user.username || "there"}</strong>,</p>
                  <p>You have an upcoming study session.</p>

                  <table style="width: 100%; margin-top: 10px; border-collapse: collapse;">
                    <tr>
                      <td style="padding: 8px; font-weight: bold;">📚 Subject:</td>
                      <td style="padding: 8px;">${session.subject}</td>
                    </tr>
                    <tr style="background-color: #eef2f7;">
                      <td style="padding: 8px; font-weight: bold;">🕒 Time:</td>
                      <td style="padding: 8px;">${session.start_time} - Date ${sessionDate.format("DD/MM/YYYY")}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px; font-weight: bold;">📝 Title:</td>
                      <td style="padding: 8px;">${session.title}</td>
                    </tr>
                  </table>

                  <p style="margin-top: 20px;">Get ready and be prepared!</p>
                  <p style="font-size: 13px; color: #888;">This email was automatically sent from the AI Time Table system.</p>
                </div>
                `
              )

              );
            }
          }
        }
      }
    }

    if (emailTasks.length > 0) {
      await Promise.all(emailTasks);
    }
  }
}
