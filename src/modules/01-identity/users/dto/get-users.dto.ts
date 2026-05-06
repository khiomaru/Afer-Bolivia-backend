import {
  IsOptional,
  IsString,
  IsEnum,
  IsUUID,
  IsIn,
  IsBoolean,
} from 'class-validator';
import { PaginationDto } from '../../../../common/dtos/pagination.dto';
import { UserStatus } from '../../../../common/constants/user-status.enum';
import { ApiProperty } from '@nestjs/swagger';

export enum SortByUsers {
  email = 'email',
  fullName = 'fullName',
  phone = 'phone',
  gender = 'gender',
  status = 'status',
  createdAt = 'createdAt',
}

export class GetUsersDto extends PaginationDto {
  @ApiProperty({
    description: 'Texto de búsqueda',
    required: false,
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({
    description: 'Estado del usuario',
    enum: UserStatus,
    required: false,
  })
  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus;

  @ApiProperty({
    description: 'ID del rol',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  roleId?: string;

  @ApiProperty({
    description: 'Orden de los resultados',
    required: false,
  })
  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  order?: 'ASC' | 'DESC';

  @ApiProperty({
    description: 'Campo por el cual ordenar',
    enum: SortByUsers,
    required: false,
  })
  @IsOptional()
  @IsEnum(SortByUsers)
  sortBy?: SortByUsers;

  @ApiProperty({
    description: 'Indica si se incluyen registros eliminados',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  showDeleted?: boolean;
}
