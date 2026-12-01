export interface Popup {
  id: string;
  title: string;
  description?: string;
  image?: string;
  imageKitId?: string;
  link?: string;
  enabled: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}
