import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module.js';
import { configureApp, setupSwagger } from './app.setup.js';

const app = await NestFactory.create(AppModule);
configureApp(app);
const swagger = app.get(ConfigService).get('SWAGGER_ENABLED', 'true') === 'true';
if (swagger) setupSwagger(app);
app.enableShutdownHooks();
const port = Number(app.get(ConfigService).get('API_PORT', process.env.PORT ?? 4000));
await app.listen(port, '0.0.0.0');
new Logger('Bootstrap').log(`API listening on :${port}${swagger ? ' - Swagger UI at /api/docs' : ''}`);
