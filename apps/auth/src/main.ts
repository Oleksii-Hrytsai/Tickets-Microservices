import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { AppModule } from './app.module';

async function bootstrap() {
  // Create hybrid application (HTTP + gRPC)
  const app = await NestFactory.create(AppModule);
  
  // Enable CORS for browser access
  app.enableCors();
  
  // Enable validation
  app.useGlobalPipes(new ValidationPipe());
  
  // Connect gRPC microservice
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.GRPC,
    options: {
      package: 'auth',
      protoPath: join(process.cwd(), 'apps/auth/src/proto/auth.proto'),
      url: '0.0.0.0:5002',
    },
  });

  await app.startAllMicroservices();
  await app.listen(5001);
  console.log('Auth Service HTTP is running on http://localhost:5001');
  console.log('Auth Service gRPC is listening on port 5002');
}
bootstrap();

