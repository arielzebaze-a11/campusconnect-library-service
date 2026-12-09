import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { registerWithEureka } from './eureka/eureka.client';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  app.setGlobalPrefix('api/library');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const port = Number(process.env.PORT || 8009);
  await app.listen(port, '0.0.0.0');
  console.log(`Library Service (#9) running on port ${port}`);

  registerWithEureka(port);
}
bootstrap();
