import { SetMetadata } from '@nestjs/common';
import { PermissionSlug } from 'src/common/constants/permissions';

export const META_PERMISSIONS = 'permissions';

export const PermissionProtected = (...args: PermissionSlug[]) =>
  SetMetadata(META_PERMISSIONS, args);
