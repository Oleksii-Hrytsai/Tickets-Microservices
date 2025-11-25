import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ReserveTicketCommand } from './reserve-ticket.command';
import { TicketsService } from '../tickets.service';
import { Ticket } from '../entities/ticket.entity';
import { KafkaService } from '../../kafka/kafka.service';
import { RedisService } from '../../redis/redis.service';

@CommandHandler(ReserveTicketCommand)
export class ReserveTicketHandler
  implements ICommandHandler<ReserveTicketCommand>
{
  constructor(
    private ticketsService: TicketsService,
    private kafkaService: KafkaService,
    private redisService: RedisService,
  ) {}

  async execute(command: ReserveTicketCommand): Promise<Ticket> {
    const ticket = await this.ticketsService.reserveTicket(
      command.eventId,
      command.seat,
      command.userId,
    );

    // Invalidate cache
    const cacheKey = `tickets:event:${command.eventId}`;
    await this.redisService.del(cacheKey);

    // Publish event to Kafka
    console.log('[ReserveTicketHandler] Publishing ticket.reserved event');
    await this.kafkaService.publish('ticket.reserved', {
      ticketId: ticket.id,
      eventId: ticket.eventId,
      seat: ticket.seat,
      userId: ticket.userId,
    });
    console.log('[ReserveTicketHandler] Event published successfully');

    return ticket;
  }
}

