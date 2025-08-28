import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  BadRequestException
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { UsersService } from "../users/users.service";

@Injectable()
export class AuthService {
  constructor(
    private prismaService: PrismaService,
    private userService: UsersService,
    private jwtService: JwtService,
    private configService: ConfigService
  ) {}

  async login(google_id: string): Promise<{
    status: boolean;
    message: string;
    data: { access_token: string; refresh_token: string };
  }> {
    const user = await this.userService.findUserByGoogleId(google_id);
    if (!user) {
      throw new ForbiddenException("User not found");
    }
    else if(user.status=="blocked"){
      throw new BadRequestException("User was blocked");
    }
    // Tạo access token
    const access_tokens = await this.generateAccessToken(
      user.google_id ?? "",
      user.role
    );

    //tạo refresh_token
    const refresh_token = await this.generateRefreshToken();

    try {
      await this.prismaService.users.update({
        where: { google_id },
        data: { access_token: access_tokens, refresh_token },
      });

      return {
        status: true,
        message: "Login successful",
        data: { access_token: access_tokens, refresh_token },
      };
    } catch (error: unknown) {
      const err = error as { code?: string };

      console.error("Update failed:", err);

      if (err.code === "P2025") {
        throw new ForbiddenException(
          "Cannot update tokens: User not found in DB."
        );
      }

      throw new InternalServerErrorException("Failed to update tokens");
    }
  }

  async refreshAccessToken(
    refresh_token: string
  ): Promise<{ access_token: string }> {
    const user = await this.prismaService.users.findFirst({
      where: {
        refresh_token: refresh_token,
      },
    });

    if (!user) {
      throw new NotFoundException("Không tìm thấy người dùng");
    }

    try {
      let access_token = "";
      if (user.access_token == "") {
        access_token = await this.generateAccessToken(
          user.google_id ?? "",
          user.role
        )
         await this.prismaService.users.update({
        where: { google_id: user.google_id ?? "" },
        data: { access_token },
      });
      } else {
        access_token = await this.generateAccessToken(user.id, user.role);
         await this.prismaService.users.update({
        where: {id: user.id },
        data: { access_token },
      });
      }
     

      return { access_token };
    } catch (error: unknown) {
      const err = error as { code?: string };

      console.error("Update failed:", err);

      if (err.code === "P2025") {
        throw new ForbiddenException(
          "Cannot update tokens: User not found in DB."
        );
      }

      throw new InternalServerErrorException("Failed to refresh tokens");
    }
  }

  async generateAccessToken(google_id: string, role: string): Promise<string> {
    const payload = {
      sub: google_id,
      role,
    };

    return this.jwtService.signAsync(payload, {
      expiresIn: "1h",
      secret: this.configService.get("ACCESS_TOKEN_SECRET"),
    });
  }

  async generateRefreshToken(): Promise<string> {
    return this.jwtService.signAsync(
      {},
      {
        expiresIn: "30d",
        secret: this.configService.get("REFRESH_TOKEN_SECRET"),
      }
    );
  }

  async loginWithpassword(username: string, password: string) {
    const account = await this.prismaService.users.findFirst({
      where: {
        username,
        password,
      },
    });

    if (!account) {
      throw new NotFoundException("Account does not exist");
    }
    // Tạo access token
    const access_token = await this.generateAccessToken(
      account.id,
      account.role
    );

    //tạo refresh_token
    const refresh_token = await this.generateRefreshToken();

    await this.prismaService.users.update({
      where: {
        id: account.id,
      },
      data: {
        access_token,
        refresh_token,
      },
    });

    return {
      status: true,
      message: "Login successful",
      access_token,
      refresh_token,
    };
  }
}
