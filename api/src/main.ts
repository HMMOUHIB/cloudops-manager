import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger , ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Configuration (.env)
  const config = app.get(ConfigService);
  const port = Number(config.get('API_PORT', 4000));
  const frontendURL = config.getOrThrow<string>('FRONTEND_URL');

  // HTTP setup
  app.setGlobalPrefix('api');
  app.enableCors({ origin: frontendURL });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
    // Swagger
  const swagger = new DocumentBuilder()
    .setTitle('CloudOps Manager API')
    .setVersion('1.0')
    .addBearerAuth()
    .addSecurityRequirements('bearer')
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, swagger));

  // Start server
  await app.listen(port);
  Logger.log(`API running on http://localhost:${port}/api`, 'Bootstrap');
}
bootstrap();
