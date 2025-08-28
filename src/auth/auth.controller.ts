/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
  ForbiddenException,
  BadRequestException,
} from "@nestjs/common";
import { Google_auth_Guard } from "./guard/google_auth.guard";
import { AuthService } from "./auth.service";
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";

@ApiTags("Auth")
@Controller("auth")
export class AuthController {
  constructor(private authService: AuthService) {}
  @Get("google/login")
  @UseGuards(Google_auth_Guard)
  @ApiOperation({ summary: "Chuyển hướng đến Google để đăng nhập" })
  googleLogin() {}

  @Get("google/callback")
  @ApiOperation({
    summary:
      "Xử lý callback sau khi đăng nhập Google redirec đến http://localhot:3001?access_token&refresh_token",
  })
  @UseGuards(Google_auth_Guard)
  async googleCallBack(@Req() req, @Res() res) {
    try {
      const response = await this.authService.login(req.user.google_id);

      res.redirect(
        `http://localhost:5173/google/?access_token=${response.data.access_token}&refresh_token=${response.data.refresh_token}`
      );
    } catch (error) {
      // Trích xuất message từ lỗi
      const message =
        error instanceof ForbiddenException ||
        error instanceof BadRequestException
          ? error.message
          : "Internal Server Error";

      // Encode để không lỗi URL
      const encodedMessage = encodeURIComponent(message);

      // Redirect với lỗi
      res.redirect(`http://localhost:5173/google/?error=${encodedMessage}`);
    }
  }

  @ApiOperation({ summary: "Lấy access token mới từ refresh token" })
  @ApiBody({
    schema: { example: { refresh_token: "your_refresh_token_here" } },
  })
  @ApiResponse({ status: 200, description: "Trả về access token mới" })
  @Post("refresh_token")
  refreshToken(@Body("refresh_token") refresh_token: string) {
    return this.authService.refreshAccessToken(refresh_token);
  }

  @Post("test/login")
  @ApiOperation({ summary: "chỉ dùng cho test ở dev " })
  async TestLogin(@Body("google_id") googleID: string) {
    return this.authService.login(googleID);
  }

  @Post("login")
  @ApiOperation({ summary: "Đăng nhập bằng username và password" })
  @ApiResponse({ status: 200, description: "Đăng nhập thành công" })
  @ApiResponse({ status: 404, description: "Tài khoản không tồn tại" })
  @ApiBody({
    schema: {
      type: "object",
      properties: {
        username: { type: "string", example: "username123" },
        password: { type: "string", example: "password123" },
      },
      required: ["username", "password"],
    },
  })
  async login(@Body() body: any) {
    return this.authService.loginWithpassword(body.username, body.password);
  }
}
