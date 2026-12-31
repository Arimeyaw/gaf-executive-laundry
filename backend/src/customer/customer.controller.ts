import { BadRequestException, Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../auth/roles.enum.js';
import { CustomerService } from './customer.service.js';

interface CustomerRequest extends Request { user: { userId: string } }

@Controller('customer')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.CUSTOMER)
export class CustomerController {
  constructor(private readonly customer: CustomerService) {}

  @Get('cleaning/services') services() { return this.customer.getCleaningServices(); }
  @Post('cleaning/bookings') booking(@Req() req: CustomerRequest, @Body() body: unknown) { return this.customer.createCleaningBooking(req.user.userId, body); }
  @Get('cleaning/bookings') bookings(@Req() req: CustomerRequest) { return this.customer.getCleaningBookings(req.user.userId); }
  @Get('products') products() { return this.customer.getProducts(); }
  @Get('cart') cart(@Req() req: CustomerRequest) { return this.customer.getCart(req.user.userId); }
  @Post('cart/items') addCartItem(@Req() req: CustomerRequest, @Body() body: unknown) { return this.customer.addCartItem(req.user.userId, body); }
  @Patch('cart/items/:itemType/:itemId') updateCartItem(@Req() req: CustomerRequest, @Param('itemType') itemType: string, @Param('itemId') itemId: string, @Body() body: unknown) {
    if (itemType !== 'product' && itemType !== 'laundry') throw new BadRequestException('Cart item type is invalid');
    return this.customer.updateCartItem(req.user.userId, itemType === 'product' ? 'PRODUCT' : 'LAUNDRY', itemId, body);
  }
  @Post('orders') checkout(@Req() req: CustomerRequest, @Body() body: unknown) { return this.customer.checkout(req.user.userId, body); }
  @Get('orders') orders(@Req() req: CustomerRequest) { return this.customer.getOrders(req.user.userId); }
  @Get('notifications') notifications(@Req() req: CustomerRequest) { return this.customer.getNotifications(req.user.userId); }
  @Patch('notifications/:id/read') readNotification(@Req() req: CustomerRequest, @Param('id') id: string) { return this.customer.markNotificationRead(req.user.userId, id); }
}
