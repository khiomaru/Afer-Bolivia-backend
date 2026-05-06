import { PartialType } from '@nestjs/swagger';
import { CreateCategoryDto } from './create-category.dto';

/**
 * DTO para la actualización de categorías.
 * Hereda todas las propiedades de CreateCategoryDto pero las marca como opcionales
 * para permitir actualizaciones parciales (PATCH).
 */
export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {}
