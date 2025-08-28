import { PrismaService } from "../prisma/prisma.service";
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  InternalServerErrorException,
  HttpException
} from "@nestjs/common";
import { CreateDTO } from "../users/dto";
import { OccupationalType, Prisma, users, StatusType } from "@prisma/client";

@Injectable()
export class UsersService {
  constructor(private prismaService: PrismaService) {}

  async create(createDTO: CreateDTO): Promise<users> {
    try {
      const user = await this.prismaService.users.create({
        data: {
          google_id: createDTO.google_id,
          username: createDTO.username,
          email: createDTO.email,
        },
        select: {
          id: true,
          google_id: true,
          username: true,
          email: true,
          role: true,
          occupational: true,
          status: true,
          access_token: true,
          refresh_token: true,
          updated_at: true,
          created_at: true,
          isFirstLogin: true,
          password: true,
        },
      });

      return user;
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        throw new ForbiddenException("user with email already exits");
      }
      throw new Error("Failed to create user");
    }
  }

  async findUserByGoogleId(google_id: string): Promise<users | null> {
    if (!google_id) return null;
    return await this.prismaService.users.findUnique({
      where: { google_id },
    });
  }

  async findUserById(id: string): Promise<users | null> {
    if (!id) return null;
    return await this.prismaService.users.findUnique({
      where: { id },
    });
  }
  async changeOccupational(
    type: OccupationalType,
    google_id: string
  ): Promise<{ status: boolean; message: string }> {
    try {
      await this.prismaService.users.update({
        data: {
          occupational: type,
        },
        where: {
          google_id,
        },
      });
      return {
        status: true,
        message: "Update Occupational successful ",
      };
    } catch (error) {
      console.log(error);
      throw error;
    }
  }
  async changeStatus(status: StatusType, user_id: string):Promise<Omit<users, 'password'>> {
    try {
      const changeUser = await this.prismaService.users.update({
         where: {
          id: user_id,
        },
        data: {
          status,
        }
      });
      if (!changeUser) {
        throw new NotFoundException();
      }
      const { password, ...userWithoutPassword } = changeUser;
      return userWithoutPassword
    } catch (error) {
      if (error instanceof HttpException) {
        
        throw error;
      }
      console.error("Lỗi hệ thống:", error);
      throw new InternalServerErrorException("Lỗi hệ thống");
    }
  }
  async getAllUsers(){
    const users=this.prismaService.users.findMany();
    return users
  }
}
