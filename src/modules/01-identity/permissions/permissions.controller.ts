import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { PermissionsService } from './permissions.service';
import { Auth } from '../auth/decorators/auth.decorator';
import { PERMISSIONS } from 'src/common/constants/permissions';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Permissions')
@Controller('permissions')
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  // @Auth(PERMISSIONS.PERMISSIONS.CREATE)
  @Post('seed')
  async seedPermissions() {
    return this.permissionsService.seedPermissions();
  }

  @Auth(PERMISSIONS.PERMISSIONS.READ)
  @Get()
  async findAll() {
    return this.permissionsService.findAll();
  }

  @Auth(PERMISSIONS.PERMISSIONS.READ)
  @Post('by-slugs')
  findBySlugs(@Body('slugs') slugs: string[]) {
    return this.permissionsService.findBySlugs(slugs);
  }

  @Auth(PERMISSIONS.PERMISSIONS.READ)
  @Get(':term')
  async findOne(@Param('term') term: string) {
    return this.permissionsService.findOne(term);
  }
}