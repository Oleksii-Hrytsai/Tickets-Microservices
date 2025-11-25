import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { NotificationsService } from './notifications.service';

interface TicketReservedEvent {
  ticketId: string;
  eventId: string;
  seat: number;
  userId: string;
}

@Controller()
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @EventPattern('ticket.reserved')
  async handleTicketReserved(@Payload() data: TicketReservedEvent) {
    console.log('[NotificationsController] Received ticket.reserved event:', data);
    await this.notificationsService.handleTicketReserved(data);
  }
}

