import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  UpdateDateColumn,
} from 'typeorm';
// import { Exclude } from 'class-transformer';

/**
 * Entidad base de auditoría.
 * Todos los campos de auditoría (createdBy, updatedBy, deletedBy) se rellenan
 * automáticamente por el AuditSubscriber usando el ID del usuario autenticado
 * que viene del contexto de la petición (CLS).
 */
export abstract class AuditBaseEntity {
  @CreateDateColumn()
  createdAt?: Date;

  @UpdateDateColumn()
  updatedAt?: Date;

  @DeleteDateColumn()
  deletedAt?: Date;

  // UUID del usuario que creó el registro. Null si fue creado sin autenticación (ej. seeders).
  @Column({ type: 'uuid', nullable: true, default: null })
  createdBy?: string | null;

  // UUID del usuario que realizó la última actualización.
  @Column({ type: 'uuid', nullable: true, default: null })
  updatedBy?: string | null;

  // UUID del usuario que eliminó el registro (soft delete).
  @Column({ type: 'uuid', nullable: true, default: null })
  deletedBy?: string | null;
}
