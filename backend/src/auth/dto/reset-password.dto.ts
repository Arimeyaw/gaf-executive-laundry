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
  @MinLength(8, {
    message: 'Password must contain at least 8 characters',
  })
  @MaxLength(128)
  newPassword!: string;
}
