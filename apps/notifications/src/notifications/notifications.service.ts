import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { AuthClientService } from '../auth-client/auth-client.service';

interface TicketReservedEvent {
  ticketId: string;
  eventId: string;
  seat: number;
  userId: string;
}

@Injectable()
export class NotificationsService {
  constructor(
    private redisService: RedisService,
    private authClientService: AuthClientService,
  ) {}

  async handleTicketReserved(data: TicketReservedEvent): Promise<void> {
    // Try to get email from Redis cache first
    let email = await this.redisService.get(`user:${data.userId}:email`);

    // If not in cache, get from Auth Service
    if (!email) {
      const user = await this.authClientService.getUserById(data.userId);
      if (user) {
        email = user.email;
        // Cache the email
        await this.redisService.set(`user:${data.userId}:email`, email, 3600);
      }
    }

    if (email) {
      console.log(
        `Email sent to user ${email} for ticket ${data.ticketId}`,
      );
    } else {
      console.log(
        `Email sent to user <unknown> for ticket ${data.ticketId}`,
      );
    }
  }
}

