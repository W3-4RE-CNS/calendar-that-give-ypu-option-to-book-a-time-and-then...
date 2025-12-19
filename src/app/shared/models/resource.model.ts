export enum ResourceType {
  MEETING_ROOM = 'meeting_room',
  PROJECTOR = 'projector',
  LAPTOP = 'laptop',
  OTHER = 'other'
}

export interface Resource {
  id: string;
  name: string;
  type: ResourceType;
  description?: string;
  capacity?: number;
  location?: string;
  isActive: boolean;
  features?: string[];
}
