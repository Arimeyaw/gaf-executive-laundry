import { Module } from '@nestjs/common';
import { BusinessController, PublicBusinessController } from './business.controller.js';
import { BusinessService } from './business.service.js';

@Module({ controllers: [PublicBusinessController, BusinessController], providers: [BusinessService] })
export class BusinessModule {}
