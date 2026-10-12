import { Observable } from 'rxjs';
import { Attachment, AttachmentEntityType } from '../models';

export abstract class AttachmentRepository {
  abstract list(businessId: string, entityType: AttachmentEntityType, entityId: string): Observable<Attachment[]>;
  abstract upload(
    businessId: string,
    payload: Omit<Attachment, 'id' | 'businessId' | 'uploadedAt' | 'url'> & { dataUrl?: string },
  ): Observable<Attachment>;
  abstract remove(businessId: string, id: string): Observable<void>;
}
