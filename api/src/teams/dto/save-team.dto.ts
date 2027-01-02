import { IsString, MinLength } from 'class-validator';

export class SaveTeamDto {
  @IsString()
  @MinLength(2)
  name: string;
}
