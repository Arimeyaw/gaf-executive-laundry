import { IsEnum, IsUUID } from 'class-validator';

export enum PaymentOrderType {
  LAUNDRY = 'LAUNDRY',
  PRODUCT = 'PRODUCT',
}

export class InitializePaymentDto {
  @IsEnum(PaymentOrderType)
  orderType: PaymentOrderType;

  @IsUUID()
  orderId: string;
}
