import { BadRequestException, Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../auth/roles.enum.js';
import { OperationsService } from './operations.service.js';

@Controller('admin/operations')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.MANAGER)
export class OperationsController {
  constructor(private readonly operations: OperationsService) {}
  @Get('branches') branches() { return this.operations.getBranches(); }
  @Post('branches') createBranch(@Body() body: unknown) { return this.operations.createBranch(body); }
  @Patch('branches/:id') updateBranch(@Param('id') id: string, @Body() body: unknown) { return this.operations.updateBranch(id, body); }
  @Patch('branches/:id/status') branchStatus(@Param('id') id: string, @Body() body: unknown) { return this.operations.setBranchStatus(id, body); }
  @Get('cleaning-bookings') cleaningBookings(@Query('status') status?: string) { return this.operations.getCleaningBookings(status); }
  @Patch('cleaning-bookings/:id/status') cleaningBookingStatus(@Param('id') id: string, @Body() body: unknown) { return this.operations.updateCleaningBookingStatus(id, body); }
  @Get('laundry-orders') laundryOrders(@Query('status') status?: string) { return this.operations.getLaundryOrders(status); }
  @Patch('laundry-orders/:id/status') laundryOrderStatus(@Param('id') id: string, @Body() body: unknown) { return this.operations.updateLaundryOrderStatus(id, body); }
  @Post('laundry-orders/:id/passport-updates') laundryPassportUpdate(@Param('id') id: string, @Body() body: unknown) { return this.operations.addLaundryPassportUpdate(id, body); }
  @Get('product-orders') productOrders(@Query('status') status?: string) { return this.operations.getProductOrders(status); }
  @Patch('product-orders/:id/status') productOrderStatus(@Param('id') id: string, @Body() body: unknown) { return this.operations.updateProductOrderStatus(id, body); }
  @Get('deliveries') deliveries(@Query('status') status?: string) { return this.operations.getDeliveries(status); }
  @Patch('deliveries/:id/status') deliveryStatus(@Param('id') id: string, @Body() body: unknown) { return this.operations.updateDeliveryStatus(id, body); }
}
