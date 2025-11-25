import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UnauthorizedException, ConflictException, BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { User } from './entities/user.entity';
import { RedisService } from '../redis/redis.service';

describe('AuthService', () => {
  let service: AuthService;
  let userRepository: Repository<User>;
  let redisService: RedisService;

  const mockUserRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockRedisService = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: RedisService,
          useValue: mockRedisService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    redisService = module.get<RedisService>(RedisService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      const email = 'test@example.com';
      const password = 'password123';
      const hashedPassword = 'hashedPassword';

      mockUserRepository.findOne.mockResolvedValue(null);
      mockUserRepository.create.mockReturnValue({
        email,
        passwordHash: hashedPassword,
      });
      mockUserRepository.save.mockResolvedValue({
        id: 'user-id',
        email,
        passwordHash: hashedPassword,
        createdAt: new Date(),
      });

      jest.spyOn(bcrypt, 'hash').mockResolvedValue(hashedPassword as never);

      const result = await service.register(email, password);

      expect(result.email).toBe(email);
      expect(mockUserRepository.findOne).toHaveBeenCalledWith({ where: { email } });
      expect(mockUserRepository.create).toHaveBeenCalled();
      expect(mockUserRepository.save).toHaveBeenCalled();
    });

    it('should throw ConflictException if user already exists', async () => {
      const email = 'test@example.com';
      const password = 'password123';

      mockUserRepository.findOne.mockResolvedValue({
        id: 'existing-user-id',
        email,
        passwordHash: 'hash',
      });

      await expect(service.register(email, password)).rejects.toThrow(ConflictException);
    });

    it('should throw BadRequestException for invalid email', async () => {
      const email = 'invalid-email';
      const password = 'password123';

      await expect(service.register(email, password)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for short password', async () => {
      const email = 'test@example.com';
      const password = '12345';

      await expect(service.register(email, password)).rejects.toThrow(BadRequestException);
    });
  });

  describe('login', () => {
    it('should login user successfully', async () => {
      const email = 'test@example.com';
      const password = 'password123';
      const userId = 'user-id';
      const hashedPassword = await bcrypt.hash(password, 10);

      mockUserRepository.findOne.mockResolvedValue({
        id: userId,
        email,
        passwordHash: hashedPassword,
      });

      jest.spyOn(bcrypt, 'compare').mockResolvedValue(true as never);
      mockRedisService.set.mockResolvedValue(undefined);

      const result = await service.login(email, password);

      expect(result).toBeDefined();
      expect(typeof result).toBe('string');
      expect(mockRedisService.set).toHaveBeenCalled();
    });

    it('should throw UnauthorizedException for invalid email', async () => {
      const email = 'wrong@example.com';
      const password = 'password123';

      mockUserRepository.findOne.mockResolvedValue(null);

      await expect(service.login(email, password)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for invalid password', async () => {
      const email = 'test@example.com';
      const password = 'wrongpassword';
      const hashedPassword = await bcrypt.hash('correctpassword', 10);

      mockUserRepository.findOne.mockResolvedValue({
        id: 'user-id',
        email,
        passwordHash: hashedPassword,
      });

      jest.spyOn(bcrypt, 'compare').mockResolvedValue(false as never);

      await expect(service.login(email, password)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw BadRequestException for invalid email format', async () => {
      const email = 'invalid-email';
      const password = 'password123';

      await expect(service.login(email, password)).rejects.toThrow(BadRequestException);
    });
  });

  describe('validateUser', () => {
    it('should validate user token successfully', async () => {
      const token = 'valid-token';
      const userId = 'user-id';
      const email = 'test@example.com';

      mockRedisService.get.mockResolvedValue(userId);
      mockUserRepository.findOne.mockResolvedValue({
        id: userId,
        email,
        passwordHash: 'hash',
      });

      const result = await service.validateUser(token);

      expect(result).toEqual({ id: userId, email });
      expect(mockRedisService.get).toHaveBeenCalledWith(`session:${token}`);
    });

    it('should return null for invalid token', async () => {
      const token = 'invalid-token';

      mockRedisService.get.mockResolvedValue(null);

      const result = await service.validateUser(token);

      expect(result).toBeNull();
    });
  });

  describe('getUserById', () => {
    it('should return user by id', async () => {
      const userId = '550e8400-e29b-41d4-a716-446655440000';
      const email = 'test@example.com';

      mockUserRepository.findOne.mockResolvedValue({
        id: userId,
        email,
        passwordHash: 'hash',
      });

      const result = await service.getUserById(userId);

      expect(result).toEqual({ id: userId, email });
    });

    it('should throw BadRequestException for invalid UUID format', async () => {
      const userId = 'invalid-uuid';

      await expect(service.getUserById(userId)).rejects.toThrow(BadRequestException);
    });

    it('should return null if user not found', async () => {
      const userId = '550e8400-e29b-41d4-a716-446655440000';

      mockUserRepository.findOne.mockResolvedValue(null);

      const result = await service.getUserById(userId);

      expect(result).toBeNull();
    });
  });
});

