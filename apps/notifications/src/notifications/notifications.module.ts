import { Module } from '@nestjs/common';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { RedisModule } from '../redis/redis.module';
import { AuthClientModule } from '../auth-client/auth-client.module';

@Module({
  imports: [RedisModule, AuthClientModule],
  controllers: [NotificationsController],
  providers: [NotificationsService],
})
export class NotificationsModule {}

