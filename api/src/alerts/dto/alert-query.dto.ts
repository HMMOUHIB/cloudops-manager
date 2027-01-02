import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { PageQueryDto } from '../../common/dto/page-query.dto';

export class AlertQueryDto extends PageQueryDto {
  @IsOptional()
  @IsIn(['open', 'resolved'])
  state?: 'open' | 'resolved';

  @IsOptional()
  @IsUUID()
  serverId?: string;
}
