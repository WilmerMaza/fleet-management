export type NotificationChannel = 'IN_APP' | 'EMAIL' | 'WHATSAPP' | 'SMS' | 'PUSH';
export type NotificationStatus = 'PENDING' | 'SENT' | 'FAILED' | 'READ';

export interface AppNotification {
  id: string;
  businessId: string;
  userId?: string;
  customerId?: string;
  channel: NotificationChannel;
  title: string;
  body: string;
  status: NotificationStatus;
  eventType: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
  createdAt: string;
  sentAt?: string;
  readAt?: string;
}
