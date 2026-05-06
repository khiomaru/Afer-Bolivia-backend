import { PartialType } from '@nestjs/swagger';
import { CreateBannerDto } from './create-banner.dto';
import { OmitType } from '@nestjs/swagger';

export class UpdateBannerDto extends OmitType(PartialType(CreateBannerDto), [
  'order',
]) {}
