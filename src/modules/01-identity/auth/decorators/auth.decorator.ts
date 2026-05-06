import { applyDecorators, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth } from '@nestjs/swagger';
import { PermissionSlug } from 'src/common/constants/permissions';
import { PermissionProtected } from './permission-protected.decorator';
import { UserPermissionGuard } from '../guards/user-permission.guard';

export function Auth(...permissions: PermissionSlug[]) {
  return applyDecorators(
    ApiBearerAuth(),
    PermissionProtected(...permissions),
    UseGuards(AuthGuard('jwt'), UserPermissionGuard),
  );
}
