import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { ReorderCategoriesDto } from './dto/reorder-categories.dto';
import { GetCategoriesDto } from './dto/get-categories.dto';
import { Auth } from '../../01-identity/auth/decorators/auth.decorator';
import { PERMISSIONS } from 'src/common/constants/permissions';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Auth(PERMISSIONS.CATEGORIES.CREATE)
  @Post()
  create(@Body() createCategoryDto: CreateCategoryDto) {
    return this.categoriesService.create(createCategoryDto);
  }

  @Auth(PERMISSIONS.CATEGORIES.READ)
  @Get()
  findAll(@Query() getCategoriesDto: GetCategoriesDto) {
    return this.categoriesService.findAll(getCategoriesDto);
  }

  @Auth(PERMISSIONS.CATEGORIES.READ)
  @Get('tree')
  findForest() {
    return this.categoriesService.findForest();
  }

  @Get('max-level')
  getMaxLevel() {
    return this.categoriesService.getMaxLevel();
  }

  @Auth(PERMISSIONS.CATEGORIES.READ)
  @Get(':term')
  findOne(@Param('term') term: string) {
    return this.categoriesService.findOne(term);
  }

  @Auth(PERMISSIONS.CATEGORIES.UPDATE)
  @Patch('reorder')
  async reorder(@Body() reorderDto: ReorderCategoriesDto) {
    return this.categoriesService.reorder(reorderDto);
  }

  @Auth(PERMISSIONS.CATEGORIES.UPDATE)
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
  ) {
    return this.categoriesService.update(id, updateCategoryDto);
  }

  @Auth(PERMISSIONS.CATEGORIES.DELETE)
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.categoriesService.remove(id);
  }
}
