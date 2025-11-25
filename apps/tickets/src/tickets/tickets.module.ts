import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CqrsModule } from '@nestjs/cqrs';
import { TicketsResolver } from './tickets.resolver';
import { TicketsService } from './tickets.service';
import { Event } from './entities/event.entity';
import { Ticket } from './entities/ticket.entity';
import { ReserveTicketHandler } from './commands/reserve-ticket.handler';
import { GetTicketsHandler } from './queries/get-tickets.handler';
import { KafkaModule } from '../kafka/kafka.module';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Event, Ticket]),
    CqrsModule,
    KafkaModule,
    RedisModule,
  ],
  providers: [
    TicketsResolver,
    TicketsService,
    ReserveTicketHandler,
    GetTicketsHandler,
  ],
})
export class TicketsModule {}

