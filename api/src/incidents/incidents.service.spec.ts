import { jest } from '@jest/globals';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test } from '@nestjs/testing';
import { Incident, IncidentStatus } from './entities/incident.entity';
import { IncidentsService } from './incidents.service';

const mock = () => jest.fn<(...args: unknown[]) => Promise<unknown>>();

describe('IncidentsService', () => {
  const repository = { findOneBy: mock(), findOne: mock(), save: mock(), update: mock() };
  let service: IncidentsService;

  beforeEach(async () => {
    jest.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [IncidentsService, { provide: getRepositoryToken(Incident), useValue: repository }],
    }).compile();
    service = module.get(IncidentsService);
  });

  it('joins the active incident of the server', async () => {
    repository.findOneBy.mockResolvedValue({ id: 'active' });
    expect(await service.openFor('server-1', 'CPU')).toEqual({ id: 'active' });
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('opens an incident when none is active', async () => {
    repository.findOneBy.mockResolvedValue(null);
    await service.openFor('server-1', 'CPU');
    expect(repository.save).toHaveBeenCalledWith({ serverId: 'server-1', title: 'CPU' });
  });

  it('refuses to change a resolved incident', async () => {
    repository.findOne.mockResolvedValue({ id: '1', status: IncidentStatus.RESOLVED });
    await expect(service.changeStatus('1', IncidentStatus.OPEN)).rejects.toThrow(ConflictException);
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('answers 404 for an unknown incident', async () => {
    repository.findOne.mockResolvedValue(null);
    await expect(service.findOne('1')).rejects.toThrow(NotFoundException);
  });
});
