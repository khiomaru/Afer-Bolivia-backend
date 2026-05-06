import { UserStatus } from 'src/common/constants/user-status.enum';
import {
  BeforeInsert,
  BeforeUpdate,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserRole } from './user-role.entity';
import { UserPermission } from './user-permission.entity';
import { Gender } from 'src/common/constants/gender.enum';
import { Exclude } from 'class-transformer';

@Entity('users')
@Index(['email'])
@Index(['status'])
@Index(['deletedAt'])
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('text', { unique: true })
  email: string;

  @Exclude()
  @Column('text', { select: false, nullable: true })
  password?: string;

  @Column('text')
  fullName: string;

  @Column('text', { nullable: true })
  phone?: string;

  @Column('enum', { nullable: true, enum: Gender, default: Gender.UNDEFINED })
  gender?: Gender;

  @Exclude()
  @Column('text', { select: false, nullable: true })
  hashedRefreshToken?: string | null;

  @Column('enum', { default: UserStatus.ACTIVE, enum: UserStatus })
  status: UserStatus;

  @Column('timestamp', { nullable: true })
  emailVerifiedAt?: Date;

  @Exclude()
  @Column('text', { nullable: true, select: false })
  verificationCode?: string | null;

  @Exclude()
  @Column('timestamp', { nullable: true, select: false })
  verificationCodeExpires?: Date | null;

  @Column('text', { nullable: true })
  googleId?: string | null;

  @Exclude()
  @Column('text', { nullable: true, select: false })
  resetPasswordToken?: string | null;

  @Exclude()
  @Column('timestamp', { nullable: true, select: false })
  resetPasswordExpires?: Date | null;

  @Exclude()
  @Column('uuid', { nullable: true, default: null })
  createdBy?: string | null;

  @Column('uuid', { nullable: true, default: null })
  updatedBy?: string | null;

  @Column('uuid', { nullable: true, default: null })
  deletedBy?: string | null;

  @Column('timestamp', { nullable: true })
  lastLoginAt?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt?: Date;

  @DeleteDateColumn()
  deletedAt?: Date;

  @OneToMany(() => UserRole, (userRole) => userRole.user)
  userRoles?: UserRole[];

  @OneToMany(() => UserPermission, (userPermission) => userPermission.user)
  userPermissions?: UserPermission[];

  @BeforeInsert()
  @BeforeUpdate()
  normalizeEmail() {
    this.email = this.email.toLowerCase().trim();
  }
}
