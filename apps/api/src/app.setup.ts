import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';

/** Configuration shared by the real server (main.ts) and the e2e tests. */
export function configureApp(app: INestApplication) {
  const config = app.get(ConfigService);
  app.setGlobalPrefix('api');
  // behind the Next.js proxy / a reverse proxy, req.ip must come from X-Forwarded-For (set TRUST_PROXY=1)
  const trustProxy = config.get<string>('TRUST_PROXY', 'false');
  app.getHttpAdapter().getInstance().set('trust proxy', trustProxy === 'true' ? true : /^\d+$/.test(trustProxy) ? Number(trustProxy) : false);
  // the API only answers JSON, so nothing may be loaded or framed; Swagger UI needs its own inline scripts
  const strict = helmet({ contentSecurityPolicy: { useDefaults: false, directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } } });
  const docs = helmet({ contentSecurityPolicy: false });
  app.use((req: Request, res: Response, next: NextFunction) => (req.path.startsWith('/api/docs') ? docs : strict)(req, res, next));
  app.enableCors({
    origin: config
      .get<string>('CORS_ORIGINS', 'http://localhost:3000')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strip unknown properties
      forbidNonWhitelisted: true, // ...and reject the request instead of silently ignoring them
      transform: true,
      errorHttpStatusCode: 422,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
}

export function setupSwagger(app: INestApplication) {
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('CloudOps Manager API')
      .setDescription(
        'REST API of the CloudOps Manager platform: projects, servers, applications, simulated monitoring, alerts and incidents. ' +
          'Authenticate with POST /api/auth/login then click "Authorize" and paste the token. ' +
          'Validation errors answer 422, forbidden roles 403, resources outside your scope 404.',
      )
      .setVersion('1.0')
      .addBearerAuth()
      .build(),
  );
  SwaggerModule.setup('api/docs', app, document);
  return document;
}
