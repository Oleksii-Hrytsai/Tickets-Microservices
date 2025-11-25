import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { AuthService } from './auth.service';

interface RegisterRequest {
  email: string;
  password: string;
}

interface LoginRequest {
  email: string;
  password: string;
}

interface ValidateUserRequest {
  token: string;
}

interface GetUserByIdRequest {
  userId: string;
}

interface UserResponse {
  id: string;
  email: string;
}

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @GrpcMethod('AuthService', 'Register')
  async register(data: RegisterRequest): Promise<UserResponse> {
    const user = await this.authService.register(data.email, data.password);
    return {
      id: user.id,
      email: user.email,
    };
  }

  @GrpcMethod('AuthService', 'Login')
  async login(data: LoginRequest): Promise<{ token: string }> {
    const token = await this.authService.login(data.email, data.password);
    return { token };
  }

  @GrpcMethod('AuthService', 'ValidateUser')
  async validateUser(data: ValidateUserRequest): Promise<UserResponse | null> {
    return await this.authService.validateUser(data.token);
  }

  @GrpcMethod('AuthService', 'GetUserById')
  async getUserById(data: GetUserByIdRequest): Promise<UserResponse | null> {
    return await this.authService.getUserById(data.userId);
  }
}

