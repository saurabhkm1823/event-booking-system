import { Module } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { TypeOrmUserRepository } from './typeorm-user.repository';
import { UserEntity } from './user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserEntity]),
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = process.env.JWT_SECRET;
        if (!secret) throw new Error('JWT_SECRET environment variable is required');
        return { secret, signOptions: { expiresIn: '1h' } };
      },
    }),
  ],
  controllers: [AuthController],
  exports: [JwtModule],
  providers: [
    TypeOrmUserRepository,
    {
      provide: AuthService,
      inject: [TypeOrmUserRepository, JwtService],
      useFactory: (users: TypeOrmUserRepository, jwt: JwtService) => new AuthService(users, jwt),
    },
  ],
})
export class AuthModule {}
