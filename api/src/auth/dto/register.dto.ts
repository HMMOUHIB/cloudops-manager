import { PickType } from '@nestjs/swagger';
import { CreateUserDto } from '../../users/dto/create-user.dto';

// No role here: a visitor cannot choose to be ADMIN.
export class RegisterDto extends PickType(CreateUserDto, ['email', 'password']) {}
