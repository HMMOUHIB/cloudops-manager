import { Transform } from 'class-transformer';
import { IsEmail, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { normalizeEmail, PASSWORD_MESSAGE, PASSWORD_RULE, UserResponse } from '../../users/dto/user.dto.js';

export class LoginDto {
  /** Account email */
  @Transform(normalizeEmail)
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(1)
  @MaxLength(72)
  password: string;
}

export class RegisterDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name: string;

  @Transform(normalizeEmail)
  @IsEmail()
  email: string;

  /** 8-72 chars, at least one letter and one digit */
  @Matches(PASSWORD_RULE, { message: PASSWORD_MESSAGE })
  password: string;
}

export class LoginResponse {
  /** JWT to send as Authorization: Bearer <token> */
  accessToken: string;
  /** Token lifetime in seconds */
  expiresIn: number;
  user: UserResponse;
}
