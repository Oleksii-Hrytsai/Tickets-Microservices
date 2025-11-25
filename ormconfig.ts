import { DataSource } from 'typeorm';
import { User } from './apps/auth/src/auth/entities/user.entity';
import { Event } from './apps/tickets/src/tickets/entities/event.entity';
import { Ticket } from './apps/tickets/src/tickets/entities/ticket.entity';

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'tickets_db',
  entities: [User, Event, Ticket],
  migrations: ['migrations/*.ts'],
  synchronize: false,
});

