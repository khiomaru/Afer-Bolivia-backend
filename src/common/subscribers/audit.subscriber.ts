import { Injectable } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import {
  DataSource,
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
  SoftRemoveEvent,
  UpdateEvent,
} from 'typeorm';

function hasAuditFields(entity: unknown): entity is {
  createdBy: string | null;
  updatedBy: string | null;
  deletedBy: string | null;
  deletedAt?: Date | null;
} {
  return entity !== null && typeof entity === 'object' && 'createdBy' in entity;
}

@Injectable()
@EventSubscriber()
export class AuditSubscriber implements EntitySubscriberInterface {
  constructor(
    private readonly dataSource: DataSource,
    private readonly cls: ClsService,
  ) {
    dataSource.subscribers.push(this);
  }

  beforeInsert(event: InsertEvent<unknown>) {
    if (!hasAuditFields(event.entity)) return;

    const userId = this.cls.get<string>('userId');
    if (!userId) return;

    event.entity.createdBy = userId;
    event.entity.updatedBy = userId;
  }

  beforeUpdate(event: UpdateEvent<unknown>) {
    if (!hasAuditFields(event.entity)) return;

    const userId = this.cls.get<string>('userId');
    if (!userId) return;

    event.entity.updatedBy = userId;

    // Castear databaseEntity para acceder a deletedAt
    const dbEntity = event.databaseEntity as
      | { deletedAt?: Date | null }
      | undefined;

    const wasNotDeleted = !dbEntity?.deletedAt;
    const isNowDeleted = !!event.entity.deletedAt;

    if (wasNotDeleted && isNowDeleted) {
      event.entity.deletedBy = userId;
    }
  }

  beforeSoftRemove(event: SoftRemoveEvent<unknown>) {
    // Cubre softRemove() — TypeORM también dispara beforeUpdate después,
    // pero deletedBy ya estará seteado, así que la doble asignación es inofensiva.
    if (!hasAuditFields(event.entity)) return;

    const userId = this.cls.get<string>('userId');
    if (!userId) return;

    event.entity.deletedBy = userId;
    event.entity.updatedBy = userId;
  }
}
