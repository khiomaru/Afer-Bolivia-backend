import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { User } from 'src/modules/01-identity/users/entities/user.entity';

export interface AuditUser {
  id: string;
  fullName: string;
}

export interface AuditInfo {
  createdBy: AuditUser | null;
  updatedBy: AuditUser | null;
  deletedBy: AuditUser | null;
}

type AuditIds = {
  createdBy?: string | null;
  updatedBy?: string | null;
  deletedBy?: string | null;
};

@Injectable()
export class AuditMapperService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  /**
   * Resuelve los campos de auditoría de un solo registro.
   * Hace UNA sola consulta a la BD con todos los IDs únicos.
   *
   * @example
   * const audit = await this.auditMapper.resolve({
   *   createdBy: product.createdBy,
   *   updatedBy: product.updatedBy,
   *   deletedBy: product.deletedBy,
   * });
   * // audit.createdBy → { id: 'uuid', fullName: 'Juan Pérez' }
   * // audit.updatedBy → { id: 'uuid', fullName: 'Ana Torres' }
   * // audit.deletedBy → null  (si no fue eliminado)
   */
  async resolve(ids: AuditIds): Promise<AuditInfo> {
    const [list] = await this.resolveList([ids]);
    return list;
  }

  /**
   * Resuelve los campos de auditoría de una lista de registros.
   * Hace UNA sola consulta a la BD sin importar cuántos registros sean.
   *
   * @example
   * const audits = await this.auditMapper.resolveList(
   *   products.map(p => ({ createdBy: p.createdBy, updatedBy: p.updatedBy, deletedBy: p.deletedBy }))
   * );
   * // audits[0].createdBy → { id: 'uuid', fullName: 'Juan Pérez' }
   * // audits[1].updatedBy → { id: 'uuid', fullName: 'Ana Torres' }
   */
  async resolveList(items: AuditIds[]): Promise<AuditInfo[]> {
    // 1. Recoge todos los IDs únicos de la lista completa
    const allIds = items.flatMap((i) => [
      i.createdBy,
      i.updatedBy,
      i.deletedBy,
    ]);
    const uniqueIds = [...new Set(allIds.filter((id): id is string => !!id))];

    // 2. Una sola consulta a la BD para todos los usuarios involucrados
    const usersMap = new Map<string, AuditUser>();
    if (uniqueIds.length > 0) {
      const users = await this.userRepository.find({
        where: { id: In(uniqueIds) },
        select: { id: true, fullName: true },
        withDeleted: true, // Incluye usuarios eliminados (soft delete) para la auditoría
      });
      users.forEach((u) =>
        usersMap.set(u.id, { id: u.id, fullName: u.fullName }),
      );
    }

    // 3. Mapea cada item a su AuditInfo usando el Map ya construido
    const toAuditUser = (id?: string | null): AuditUser | null =>
      id ? (usersMap.get(id) ?? null) : null;

    return items.map((i) => ({
      createdBy: toAuditUser(i.createdBy),
      updatedBy: toAuditUser(i.updatedBy),
      deletedBy: toAuditUser(i.deletedBy),
    }));
  }
}
