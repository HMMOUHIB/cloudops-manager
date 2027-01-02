import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('Security (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    await app.init();
  });

  afterAll(() => app.close());

  it('answers the health check without a token', () =>
    request(app.getHttpServer()).get('/health').expect(200).expect({ status: 'ok' }));

  it.each(['/projects', '/servers', '/alerts', '/dashboard'])('GET %s needs a token', (path) =>
    request(app.getHttpServer()).get(path).expect(401),
  );

  it('rejects a forged token', () =>
    request(app.getHttpServer())
      .get('/projects')
      .set('Authorization', 'Bearer not-a-real-token')
      .expect(401));

  it('rejects an unknown account', () =>
    request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'nobody@example.com', password: 'WrongPassword1' })
      .expect(401));
});
