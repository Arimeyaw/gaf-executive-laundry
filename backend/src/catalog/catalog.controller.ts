import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../auth/roles.enum.js';
import { CatalogService } from './catalog.service.js';

@Controller('admin/catalog')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.MANAGER)
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}
  @Get('products') products() { return this.catalog.products(); }
  @Get('categories') categories() { return this.catalog.categories(); }
  @Post('categories') createCategory(@Body() body: unknown) { return this.catalog.createCategory(body); }
  @Patch('categories/:id') updateCategory(@Param('id') id: string, @Body() body: unknown) { return this.catalog.updateCategory(id, body); }
  @Post('products') createProduct(@Body() body: unknown) { return this.catalog.createProduct(body); }
  @Patch('products/:id') updateProduct(@Param('id') id: string, @Body() body: unknown) { return this.catalog.updateProduct(id, body); }
  @Patch('products/:id/status') setProductStatus(@Param('id') id: string, @Body() body: unknown) { return this.catalog.setProductStatus(id, body); }
  @Get('cleaning-services') cleaningServices() { return this.catalog.cleaningServices(); }
  @Post('cleaning-services') createCleaningService(@Body() body: unknown) { return this.catalog.createCleaningService(body); }
  @Patch('cleaning-services/:id') updateCleaningService(@Param('id') id: string, @Body() body: unknown) { return this.catalog.updateCleaningService(id, body); }
  @Patch('cleaning-services/:id/status') setCleaningStatus(@Param('id') id: string, @Body() body: unknown) { return this.catalog.setCleaningStatus(id, body); }
}
