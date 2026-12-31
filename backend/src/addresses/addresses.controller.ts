import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Req,
  UseGuards,
} from '@nestjs/common';

import { AddressesService } from './addresses.service.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

import { CreateAddressDto } from './dto/create-address.dto.js';
import { UpdateAddressDto } from './dto/update-address.dto.js';

@Controller('addresses')
@UseGuards(JwtAuthGuard)
export class AddressesController {
  constructor(
    private readonly addressesService: AddressesService,
  ) {}

  // CREATE ADDRESS
  @Post()
  createAddress(
    @Req() req: any,
    @Body() dto: CreateAddressDto,
  ) {
    return this.addressesService.createAddress(
      req.user.userId,
      dto,
    );
  }

  // GET MY ADDRESSES
  @Get()
  getMyAddresses(@Req() req: any) {
    return this.addressesService.getMyAddresses(
      req.user.userId,
    );
  }

  // GET SINGLE ADDRESS
  @Get(':id')
  getAddressById(
    @Req() req: any,
    @Param('id') id: string,
  ) {
    return this.addressesService.getAddressById(
      req.user.userId,
      id,
    );
  }

  // UPDATE ADDRESS
  @Patch(':id')
  updateAddress(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateAddressDto,
  ) {
    return this.addressesService.updateAddress(
      req.user.userId,
      id,
      dto,
    );
  }

  // DELETE ADDRESS
  @Delete(':id')
  deleteAddress(
    @Req() req: any,
    @Param('id') id: string,
  ) {
    return this.addressesService.deleteAddress(
      req.user.userId,
      id,
    );
  }

  // SET DEFAULT ADDRESS
  @Patch(':id/default')
  setDefaultAddress(
    @Req() req: any,
    @Param('id') id: string,
  ) {
    return this.addressesService.setDefaultAddress(
      req.user.userId,
      id,
    );
  }
}
