import {
  BeforeInsert,
  BeforeUpdate,
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserRole } from '../../users/entities/user-role.entity';
import { RolePermission } from './role-permission.entity';
import { AuditBaseEntity } from 'src/common/entities/audit-base.entity';

@Entity('roles')
@Index(['slug'])
@Index(['deletedAt'])
export class Role extends AuditBaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('text', { unique: true })
  name: string;

  @Column('text', { unique: true })
  slug: string;

  @Column('text', { nullable: true })
  description?: string;

  @Column('boolean', { default: false })
  isSystem: boolean;

  @OneToMany(() => UserRole, (userRole) => userRole.role)
  userRoles: UserRole[];

  @OneToMany(() => RolePermission, (rolePermission) => rolePermission.role)
  rolePermissions: RolePermission[];

  @BeforeInsert()
  @BeforeUpdate()
  normalizeSlug() {
    // Si no hay slug, pero sí hay nombre, lo generamos en base al nombre
    if (!this.slug && this.name) {
      this.slug = this.name.toLowerCase().trim().replace(/\s+/g, '-');
    }

    // Si ya existe algún slug, nos aseguramos que esté en su formato correcto
    if (this.slug) {
      this.slug = this.slug.toLowerCase().trim().replace(/\s+/g, '-');
    }
  }
}
