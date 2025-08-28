import { PrismaService } from "../../prisma/prisma.service";
import { Injectable, InternalServerErrorException } from "@nestjs/common";
import dayjs from "dayjs";
@Injectable()
export class LoginSessionService {
  constructor(private prismaService: PrismaService) {}

  async createLoginSession(user_id: string) {
    try {
      const today = dayjs().format("YYYY-MM-DD");
      const todayDate = new Date(today); // đây là đối tượng Date hợp lệ
      const check = await this.prismaService.loginSessions.findFirst({
        where: {
          user_id,
          date: todayDate,
        },
      });
      if (!check) {
        await this.prismaService.loginSessions.create({
          data: {
            user_id,
            date: todayDate,
            login_time: new Date(),
          },
        });
      } else {
        if (!check.logout_time) {
          const now = new Date();
          const loginTime = check.login_time;
          const sessionDuration = Math.floor(
            check.session_duration ||
              0 + (now.getTime() - new Date(loginTime).getTime()) / 1000 / 60 // tính đến phút
          );
          await this.prismaService.loginSessions.update({
            data: {
              login_time: new Date(),
              session_duration: sessionDuration,
            },
            where: {
              user_id_date: {
                user_id: user_id,
                date: todayDate,
              },
            },
          });
        } else {
          await this.prismaService.loginSessions.update({
            data: {
              login_time: new Date(),
            },
            where: {
              user_id_date: {
                user_id: user_id,
                date: todayDate,
              },
            },
          });
        }
      }
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException("InternalServerError");
    }
  }

  async endLoginSession(user_id: string) {
    try {
      const today = dayjs().format("YYYY-MM-DD");
      const todayDate = new Date(today); // đây là đối tượng Date hợp lệ
      //kiểm tra xem đã qua ngày mới
      const check = await this.prismaService.loginSessions.findFirst({
        where: {
          user_id,
          date: todayDate,
        },
      });
      if (!check) {
        const yesterday = dayjs().subtract(1, "day").startOf("day").toDate();
        const loginSessions = await this.prismaService.loginSessions.findUnique(
          {
            where: {
              user_id_date: {
                user_id,
                date: yesterday,
              },
            },
          }
        );

        if (!loginSessions) {
          throw new Error("Không tìm thấy phiên đăng nhập hôm qua");
        }

        const loginTime = loginSessions.login_time;
        const endOfDay = dayjs(loginTime).add(1, "day").startOf("day").toDate();
        const sessionDuration = Math.floor(
          loginSessions.session_duration ||
            0 + (endOfDay.getTime() - new Date(loginTime).getTime()) / 1000 / 60 // tính đến phút
        );
     
        await this.prismaService.loginSessions.update({
          data: {
            logout_time: new Date(),
            session_duration: sessionDuration,
          },
          where: {
            user_id_date: {
              user_id: user_id,
              date: yesterday,
            },
          },
        });

        //tạo thời gian cho ngày mới
        await this.prismaService.loginSessions.create({
          data: {
            user_id,
            date: new Date(today),
            login_time: endOfDay,
          },
        });
      } else {
        const loginSessions = await this.prismaService.loginSessions.findUnique(
          {
            where: {
              user_id_date: {
                user_id,
                date: todayDate,
              },
            },
          }
        );
        if (!loginSessions) {
          throw new Error("Không tìm thấy phiên đăng nhập ");
        }
        const now = new Date();
        const loginTime = loginSessions.login_time;
        const sessionDuration = Math.floor(
          loginSessions.session_duration ||
            0 + (now.getTime() - new Date(loginTime).getTime()) / 1000 / 60 // tính đến phút
        );
        await this.prismaService.loginSessions.update({
          data: {
            logout_time: new Date(),
            session_duration: sessionDuration,
          },
          where: {
            user_id_date: {
              user_id: user_id,
              date: todayDate,
            },
          },
        });
      }
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException("InternalServerError");
    }
  }
}
