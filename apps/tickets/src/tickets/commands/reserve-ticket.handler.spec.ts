import { Test, TestingModule } from '@nestjs/testing';
import { ReserveTicketHandler } from './reserve-ticket.handler';
import { ReserveTicketCommand } from './reserve-ticket.command';
import { TicketsService } from '../tickets.service';
import { KafkaService } from '../../kafka/kafka.service';
import { RedisService } from '../../redis/redis.service';
import { Ticket, TicketStatus } from '../entities/ticket.entity';

describe('ReserveTicketHandler', () => {
  let handler: ReserveTicketHandler;
  let ticketsService: TicketsService;
  let kafkaService: KafkaService;
  let redisService: RedisService;

  const mockTicketsService = {
    reserveTicket: jest.fn(),
  };

  const mockKafkaService = {
    publish: jest.fn(),
  };

  const mockRedisService = {
    del: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReserveTicketHandler,
        {
          provide: TicketsService,
          useValue: mockTicketsService,
        },
        {
          provide: KafkaService,
          useValue: mockKafkaService,
        },
        {
          provide: RedisService,
          useValue: mockRedisService,
        },
      ],
    }).compile();

    handler = module.get<ReserveTicketHandler>(ReserveTicketHandler);
    ticketsService = module.get<TicketsService>(TicketsService);
    kafkaService = module.get<KafkaService>(KafkaService);
    redisService = module.get<RedisService>(RedisService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should reserve ticket and publish event to Kafka', async () => {
    const eventId = '550e8400-e29b-41d4-a716-446655440000';
    const seat = 1;
    const userId = '6c5a90a8-3d2a-49d2-a7d3-e741cb99cf98';

    const mockTicket: Ticket = {
      id: 'ticket-id',
      eventId,
      seat,
      status: TicketStatus.RESERVED,
      userId,
      event: null,
    };

    mockTicketsService.reserveTicket.mockResolvedValue(mockTicket);
    mockRedisService.del.mockResolvedValue(undefined);
    mockKafkaService.publish.mockResolvedValue(undefined);

    const command = new ReserveTicketCommand(eventId, seat, userId);
    const result = await handler.execute(command);

    expect(result).toEqual(mockTicket);
    expect(mockTicketsService.reserveTicket).toHaveBeenCalledWith(eventId, seat, userId);
    expect(mockRedisService.del).toHaveBeenCalledWith(`tickets:event:${eventId}`);
    expect(mockKafkaService.publish).toHaveBeenCalledWith('ticket.reserved', {
      ticketId: mockTicket.id,
      eventId: mockTicket.eventId,
      seat: mockTicket.seat,
      userId: mockTicket.userId,
    });
  });
});

