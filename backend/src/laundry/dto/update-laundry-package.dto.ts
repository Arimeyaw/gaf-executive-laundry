import { IsArray, IsBoolean, IsInt, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class UpdateLaundryPackageDto {
  @IsOptional() @IsString() @MaxLength(100) name?: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string | null;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsNumber() @Min(0.01) price?: number;
  @IsOptional() @IsArray() @IsString({ each: true }) includes?: string[];
  @IsOptional() @IsInt() @Min(1) turnaroundHours?: number | null;
  @IsOptional() @IsString() @MaxLength(1000) imageUrl?: string | null;
  @IsOptional() @IsBoolean() isFeatured?: boolean;
}
