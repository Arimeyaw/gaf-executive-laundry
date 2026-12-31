import {
  IsUUID,
  IsInt,
  IsOptional,
  IsDateString,
  IsString,
  Min,
  Max,
  MaxLength,
} from 'class-validator';

export class CreateLaundryOrderDto {
  @IsUUID()
  packageId: string;

  @IsUUID()
  branchId: string;

  @IsInt()
  @Min(1)
  @Max(100)
  quantity: number;

  @IsOptional()
  @IsDateString()
  pickupDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
