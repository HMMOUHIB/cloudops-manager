import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { RateLimit } from '../common/guards/rate-limit.guard.js';
import type { AuthUser } from '../common/types.js';
import { UserResponse } from '../users/dto/user.dto.js';
import { AuthService } from './auth.service.js';
import { LoginDto, LoginResponse, RegisterDto } from './dto/auth.dto.js';

// Brute-force protection on credential endpoints: attempts per minute, per IP and per email (configurable for tests).
const CREDENTIAL_LIMIT = Number(process.env.AUTH_RATE_LIMIT ?? 10);

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @RateLimit(CREDENTIAL_LIMIT)
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Log in with email and password and receive a JWT' })
  @ApiOkResponse({ type: LoginResponse })
  @ApiUnauthorizedResponse({ description: 'Invalid email or password' })
  @ApiTooManyRequestsResponse({ description: 'Too many attempts, retry later' })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Public()
  @RateLimit(CREDENTIAL_LIMIT)
  @Post('register')
  @ApiOperation({ summary: 'Self-register (always creates a VIEWER; can be disabled with ALLOW_REGISTRATION=false)' })
  @ApiCreatedResponse({ type: LoginResponse })
  @ApiConflictResponse({ description: 'Email already used' })
  @ApiForbiddenResponse({ description: 'Registration disabled' })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({ summary: 'Protected profile of the authenticated user' })
  @ApiOkResponse({ type: UserResponse })
  me(@CurrentUser() user: AuthUser) {
    return this.auth.profile(user);
  }

  @ApiBearerAuth()
  @Post('logout')
  @HttpCode(204)
  @ApiOperation({ summary: 'Log out: revokes every token issued so far for this account' })
  @ApiNoContentResponse({ description: 'Logged out' })
  logout(@CurrentUser() user: AuthUser) {
    return this.auth.logout(user);
  }
}
