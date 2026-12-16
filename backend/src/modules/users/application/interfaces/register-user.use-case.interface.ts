import { RegisterUserDto } from '../dtos/register-user.dto';
import { UserResponseDto } from '../dtos/user-response.dto';

export const REGISTER_USER_USE_CASE = Symbol('REGISTER_USER_USE_CASE');

export type RegisterUserResult =
  | {
      requiresVerification: true;
    }
  | {
      requiresVerification: false;
      accessToken: string;
      refreshToken: string;
      sessionTtlSeconds: number;
      user: UserResponseDto;
    };

export interface IRegisterUserUseCase {
  execute(dto: RegisterUserDto, deviceInfo: string, ipAddress: string): Promise<RegisterUserResult>;
}
