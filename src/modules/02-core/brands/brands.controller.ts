import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';
import { GetBrandsDto } from './dto/get-brands.dto';
import { ReorderBrandsDto } from './dto/reorder-brands.dto';
import { BrandsService } from './brands.service';
import { Auth } from '../../01-identity/auth/decorators/auth.decorator';
import { PERMISSIONS } from 'src/common/constants/permissions';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Brands')
@Controller('brands')
export class BrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  @Auth(PERMISSIONS.BRANDS.CREATE)
  @Post()
  create(@Body() createBrandDto: CreateBrandDto) {
    return this.brandsService.create(createBrandDto);
  }

  @Auth(PERMISSIONS.BRANDS.READ)
  @Get()
  findAll(@Query() getBrandsDto: GetBrandsDto) {
    return this.brandsService.findAll(getBrandsDto);
  }

  @Auth(PERMISSIONS.BRANDS.READ)
  @Get(':term')
  findOne(@Param('term') term: string) {
    return this.brandsService.findOne(term);
  }

  @Auth(PERMISSIONS.BRANDS.UPDATE)
  @Patch('reorder')
  reorder(@Body() reorderDto: ReorderBrandsDto) {
    return this.brandsService.reorder(reorderDto);
  }

  @Auth(PERMISSIONS.BRANDS.UPDATE)
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateBrandDto: UpdateBrandDto,
  ) {
    return this.brandsService.update(id, updateBrandDto);
  }

  @Auth(PERMISSIONS.BRANDS.DELETE)
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.brandsService.remove(id);
  }
}
