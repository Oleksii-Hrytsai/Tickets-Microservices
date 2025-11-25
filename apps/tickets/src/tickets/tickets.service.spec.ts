import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { Ticket, TicketStatus } from './entities/ticket.entity';
import { Event } from './entities/event.entity';

describe('TicketsService', () => {
  let service: TicketsService;
  let ticketRepository: Repository<Ticket>;
  let eventRepository: Repository<Event>;

  const mockTicketRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(),
  };

  const mockEventRepository = {
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TicketsService,
        {
          provide: getRepositoryToken(Ticket),
          useValue: mockTicketRepository,
        },
        {
          provide: getRepositoryToken(Event),
          useValue: mockEventRepository,
        },
      ],
    }).compile();

    service = module.get<TicketsService>(TicketsService);
    ticketRepository = module.get<Repository<Ticket>>(getRepositoryToken(Ticket));
    eventRepository = module.get<Repository<Event>>(getRepositoryToken(Event));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getTicketsByEvent', () => {
    it('should return tickets for event', async () => {
      const eventId = '550e8400-e29b-41d4-a716-446655440000';
      const mockTickets = [
        {
          id: 'ticket-1',
          eventId,
          seat: 1,
          status: TicketStatus.AVAILABLE,
          userId: null,
        },
        {
          id: 'ticket-2',
          eventId,
          seat: 2,
          status: TicketStatus.RESERVED,
          userId: 'user-id',
        },
      ];

      mockTicketRepository.find.mockResolvedValue(mockTickets);

      const result = await service.getTicketsByEvent(eventId);

      expect(result).toEqual(mockTickets);
      expect(mockTicketRepository.find).toHaveBeenCalledWith({
        where: { eventId },
        relations: ['event'],
      });
    });
  });

  describe('reserveTicket', () => {
    const eventId = '550e8400-e29b-41d4-a716-446655440000';
    const userId = '6c5a90a8-3d2a-49d2-a7d3-e741cb99cf98';
    const seat = 1;

    it('should reserve ticket successfully', async () => {
      const mockEvent = {
        id: eventId,
        name: 'Concert',
        date: new Date(),
      };

      const mockTicket = {
        id: 'ticket-id',
        eventId,
        seat,
        status: TicketStatus.AVAILABLE,
        userId: null,
      };

      const mockReservedTicket = {
        ...mockTicket,
        status: TicketStatus.RESERVED,
        userId,
      };

      mockEventRepository.findOne.mockResolvedValue(mockEvent);
      mockTicketRepository.findOne.mockResolvedValue(mockTicket);
      mockTicketRepository.save.mockResolvedValue(mockReservedTicket);

      const result = await service.reserveTicket(eventId, seat, userId);

      expect(result.status).toBe(TicketStatus.RESERVED);
      expect(result.userId).toBe(userId);
      expect(mockTicketRepository.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException if event not found', async () => {
      mockEventRepository.findOne.mockResolvedValue(null);

      await expect(service.reserveTicket(eventId, seat, userId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException if ticket not found', async () => {
      const mockEvent = {
        id: eventId,
        name: 'Concert',
        date: new Date(),
      };

      mockEventRepository.findOne.mockResolvedValue(mockEvent);
      mockTicketRepository.findOne.mockResolvedValue(null);

      await expect(service.reserveTicket(eventId, seat, userId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ConflictException if ticket already reserved', async () => {
      const mockEvent = {
        id: eventId,
        name: 'Concert',
        date: new Date(),
      };

      const mockTicket = {
        id: 'ticket-id',
        eventId,
        seat,
        status: TicketStatus.RESERVED,
        userId: 'other-user-id',
      };

      mockEventRepository.findOne.mockResolvedValue(mockEvent);
      mockTicketRepository.findOne.mockResolvedValue(mockTicket);

      await expect(service.reserveTicket(eventId, seat, userId)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw BadRequestException for invalid eventId format', async () => {
      const invalidEventId = 'invalid-uuid';

      await expect(service.reserveTicket(invalidEventId, seat, userId)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException for invalid userId format', async () => {
      const invalidUserId = 'invalid-uuid';

      await expect(service.reserveTicket(eventId, seat, invalidUserId)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException for invalid seat number', async () => {
      await expect(service.reserveTicket(eventId, 0, userId)).rejects.toThrow(
        BadRequestException,
      );

      await expect(service.reserveTicket(eventId, -1, userId)).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});

