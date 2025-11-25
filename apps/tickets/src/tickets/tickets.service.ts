import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ticket, TicketStatus } from './entities/ticket.entity';
import { Event } from './entities/event.entity';

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(Ticket)
    private ticketRepository: Repository<Ticket>,
    @InjectRepository(Event)
    private eventRepository: Repository<Event>,
  ) {}

  async getTicketsByEvent(eventId: string): Promise<Ticket[]> {
    return this.ticketRepository.find({
      where: { eventId },
      relations: ['event'],
    });
  }

  async reserveTicket(
    eventId: string,
    seat: number,
    userId: string,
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

    const event = await this.eventRepository.findOne({
      where: { id: eventId },
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${eventId} not found.`);
    }

    const existingTicket = await this.ticketRepository.findOne({
      where: { eventId, seat },
    });

    if (!existingTicket) {
      throw new NotFoundException(`Ticket for event ${eventId} with seat ${seat} not found.`);
    }

    if (existingTicket.status !== TicketStatus.AVAILABLE) {
      throw new ConflictException(
        `Ticket for seat ${seat} is already ${existingTicket.status}. ` +
        `Current status: ${existingTicket.status}${existingTicket.userId ? `, reserved by user: ${existingTicket.userId}` : ''}.`
      );
    }

    existingTicket.status = TicketStatus.RESERVED;
    existingTicket.userId = userId;

    return await this.ticketRepository.save(existingTicket);
  }
}

