import {
  IsString,
  IsOptional,
  IsBoolean,
  MinLength,
  MaxLength,
} from 'class-validator';

export class UpdateAddressDto {
  @IsOptional()
  @IsString()
  @MaxLength(50)
  label?: string | null;

  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  addressLine?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  city?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  region?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  landmark?: string | null;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
