import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class CredentialsDto {
  @IsEmail()
  email!: string;

  // bcrypt only reads the first 72 bytes of a password.
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;
}
