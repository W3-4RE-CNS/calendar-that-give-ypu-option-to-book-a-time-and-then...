export interface Booking {
  id: string;
  resourceId: string;
  userId: string;
  userName: string;
  title: string;
  start: Date;
  end: Date;
  description?: string;
  status: 'confirmed' | 'pending' | 'cancelled';
  createdAt: Date;
}
