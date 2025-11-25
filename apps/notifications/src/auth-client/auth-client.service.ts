import { Injectable, Inject, OnModuleInit } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

interface AuthService {
  getUserById(data: { userId: string }): any;
}

@Injectable()
export class AuthClientService implements OnModuleInit {
  private authService: AuthService;

  constructor(@Inject('AUTH_SERVICE') private client: ClientGrpc) {}

  onModuleInit() {
    this.authService = this.client.getService<AuthService>('AuthService');
  }

  async getUserById(userId: string): Promise<{ id: string; email: string } | null> {
    try {
      return await firstValueFrom(this.authService.getUserById({ userId }));
    } catch (error) {
      console.error('Error fetching user from Auth Service:', error);
      return null;
    }
  }
}

