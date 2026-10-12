import { Injectable } from '@angular/core';
import { delay, Observable, of, throwError } from 'rxjs';
import { AttachmentRepository } from '../repositories/attachment.repository';
import { Attachment, AttachmentEntityType } from '../models';
import { mockDb } from './mock-db';

@Injectable()
export class AttachmentMockRepository extends AttachmentRepository {
  list(
    businessId: string,
    entityType: AttachmentEntityType,
    entityId: string,
  ): Observable<Attachment[]> {
    return of(
      mockDb.attachments.filter(
        (a) =>
          a.businessId === businessId && a.entityType === entityType && a.entityId === entityId,
      ),
    ).pipe(delay(100));
  }

  upload(
    businessId: string,
    payload: Omit<Attachment, 'id' | 'businessId' | 'uploadedAt' | 'url'> & { dataUrl?: string },
  ): Observable<Attachment> {
    const stamp = mockDb.stamp();
    const attachment: Attachment = {
      id: mockDb.id('att'),
      businessId,
      entityType: payload.entityType,
      entityId: payload.entityId,
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      sizeBytes: payload.sizeBytes,
      url: payload.dataUrl || `https://placehold.co/600x400?text=${encodeURIComponent(payload.fileName)}`,
      uploadedAt: stamp,
      uploadedBy: payload.uploadedBy,
      label: payload.label,
    };
    mockDb.attachments.unshift(attachment);
    mockDb.auditLogs.unshift({
      id: mockDb.id('audit'),
      businessId,
      actorUserId: payload.uploadedBy || 'user-admin',
      action: 'ATTACHMENT_UPLOADED',
      entityType: payload.entityType,
      entityId: payload.entityId,
      createdAt: stamp,
    });
    return of(attachment).pipe(delay(200));
  }

  remove(businessId: string, id: string): Observable<void> {
    const idx = mockDb.attachments.findIndex((a) => a.businessId === businessId && a.id === id);
    if (idx < 0) {
      return throwError(() => new Error('Evidencia no encontrada'));
    }
    mockDb.attachments.splice(idx, 1);
    return of(void 0).pipe(delay(100));
  }
}
