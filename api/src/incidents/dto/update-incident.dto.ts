import { IsEnum } from 'class-validator';
import { IncidentStatus } from '../entities/incident.entity';

export class UpdateIncidentDto {
  @IsEnum(IncidentStatus)
  status: IncidentStatus;
}
