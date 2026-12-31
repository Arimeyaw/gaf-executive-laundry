import {
  IsString,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';

export class ResetPasswordDto {
  @IsString()
  @Matches(/^[a-f0-9]{64}$/i, {
    message: 'Invalid reset token',
  })
  token!: string;

  @IsString()
  @MinLength(12, {
    message: 'Password must contain at least 12 characters',
  })
  @MaxLength(128)
  newPassword!: string;
}
