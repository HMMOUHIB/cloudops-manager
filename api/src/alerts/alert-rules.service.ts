import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateAlertRuleDto } from './dto/create-alert-rule.dto';
import { UpdateAlertRuleDto } from './dto/update-alert-rule.dto';
import { AlertRule } from './entities/alert-rule.entity';

@Injectable()
export class AlertRulesService {
  constructor(
    @InjectRepository(AlertRule)
    private readonly rulesRepository: Repository<AlertRule>,
  ) {}

  async create(dto: CreateAlertRuleDto): Promise<AlertRule> {
    await this.assertNameIsFree(dto.name);
    return this.rulesRepository.save(this.rulesRepository.create(dto));
  }

  findAll(): Promise<AlertRule[]> {
    return this.rulesRepository.find({ order: { name: 'ASC' } });
  }

  async update(id: string, dto: UpdateAlertRuleDto): Promise<AlertRule> {
    const rule = await this.findOne(id);
    if (dto.name && dto.name !== rule.name) await this.assertNameIsFree(dto.name);
    await this.rulesRepository.update(id, dto);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.rulesRepository.delete(id);
  }

  private async findOne(id: string): Promise<AlertRule> {
    const rule = await this.rulesRepository.findOneBy({ id });
    if (!rule) throw new NotFoundException('Alert rule not found');
    return rule;
  }

  private async assertNameIsFree(name: string) {
    if (await this.rulesRepository.existsBy({ name })) {
      throw new ConflictException('Rule name already in use');
    }
  }
}
