import { PrismaService } from '../prisma/prisma.service';
import { SaveAnswersDto } from './dto/saveAnswers.dto';
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

@Injectable()
export class AnswersService {
  constructor(private prismaService: PrismaService) {}

  async saveAnswers(
    body: SaveAnswersDto,
  ): Promise<{ status: boolean; message: string }> {
    try {
      const { time_tables_id, exercises_number, sessions_number, solution } =
        body;
      const checkRecord = await this.prismaService.answers.findUnique({
        where: {
          time_tables_id_exercises_number_sessions_number: {
            time_tables_id,
            exercises_number,
            sessions_number,
          },
        },
      });

      if (!checkRecord) {
        await this.prismaService.answers.create({
          data: {
            time_tables_id,
            exercises_number,
            sessions_number,
            solution,
          },
        });

        await this.prismaService.time_tables.update({
          data: {
            finished: {
              increment: 1,
            },
          },
          where: {
            id: time_tables_id,
          },
        });
      } else {
        await this.prismaService.answers.update({
          data: {
            solution,
          },
          where: {
            time_tables_id_exercises_number_sessions_number: {
              time_tables_id,
              exercises_number,
              sessions_number,
            },
          },
        });
      }

      return {
        status: true,
        message: 'Save answers successful',
      };
    } catch (error) {
      console.error('Error saving answer:', error);

      // Nếu là lỗi từ Prisma
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        throw new HttpException(
          'Lỗi cơ sở dữ liệu time_table_id không tồn tại ',
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }

      throw new HttpException(
        'Lưu đáp án thất bại',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
