import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { Ticket } from './entities/ticket.entity';
import { ReserveTicketCommand } from './commands/reserve-ticket.command';
import { GetTicketsQuery } from './queries/get-tickets.query';
import { BadRequestException } from '@nestjs/common';

@Resolver(() => Ticket)
export class TicketsResolver {
  constructor(
    private commandBus: CommandBus,
    private queryBus: QueryBus,
  ) {}

  @Query(() => [Ticket])
  async tickets(@Args('eventId') eventId: string): Promise<Ticket[]> {
    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(eventId)) {
      throw new BadRequestException('Invalid eventId format. Expected UUID.');
    }
    return this.queryBus.execute(new GetTicketsQuery(eventId));
  }

  @Mutation(() => Ticket)
  async reserveTicket(
    @Args('eventId') eventId: string,
    @Args('seat') seat: number,
    @Args('userId') userId: string,
  ): Promise<Ticket> {
    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(eventId)) {
      throw new BadRequestException('Invalid eventId format. Expected UUID.');
    }
    if (!uuidRegex.test(userId)) {
      throw new BadRequestException('Invalid userId format. Expected UUID.');
    }

    // Validate seat number
    if (!Number.isInteger(seat) || seat < 1) {
      throw new BadRequestException('Seat number must be a positive integer.');
    }

    return this.commandBus.execute(
      new ReserveTicketCommand(eventId, seat, userId),
    );
  }
}

