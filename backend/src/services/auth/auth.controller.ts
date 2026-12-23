import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from "@nestjs/common";

import type { User } from "../../../generated/prisma/client";
import { AuthGuard } from "../../guards/auth.guard";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto";
import { CurrentUser } from "../../decorators/CurrentUser";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("register")
  register() {
    throw new ForbiddenException(
      "Public registration is disabled. Ask an administrator to create your account.",
    );
  }

  @HttpCode(HttpStatus.OK)
  @Post("login")
  login(@Body() credentials: LoginDto) {
    return this.authService.loginUser(credentials);
  }

  @Get("me")
  @UseGuards(AuthGuard)
  getProfile(@CurrentUser() user: User) {
    return user;
  }
}
