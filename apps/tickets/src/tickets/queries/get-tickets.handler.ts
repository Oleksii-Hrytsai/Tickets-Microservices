import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { BadRequestException } from '@nestjs/common';
import { GetTicketsQuery } from './get-tickets.query';
import { TicketsService } from '../tickets.service';
import { Ticket } from '../entities/ticket.entity';
import { RedisService } from '../../redis/redis.service';

@QueryHandler(GetTicketsQuery)
export class GetTicketsHandler implements IQueryHandler<GetTicketsQuery> {
  constructor(
    private ticketsService: TicketsService,
    private redisService: RedisService,
  ) {}

  async execute(query: GetTicketsQuery): Promise<Ticket[]> {
    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(query.eventId)) {
      throw new BadRequestException('Invalid eventId format. Expected UUID.');
    }

    // Try to get from cache
    const cacheKey = `tickets:event:${query.eventId}`;
    const cached = await this.redisService.get(cacheKey);
    
    if (cached) {
      return JSON.parse(cached);
    }

    // If not in cache, get from database
    const tickets = await this.ticketsService.getTicketsByEvent(query.eventId);
    
    // Cache for 5 minutes
    await this.redisService.set(cacheKey, JSON.stringify(tickets), 300);
    
    return tickets;
  }
}

