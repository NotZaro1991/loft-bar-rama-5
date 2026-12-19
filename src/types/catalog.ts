import { Timestamp } from 'firebase/firestore';

export const BOOTSTRAPPED_OWNER_EMAIL = 'hs8vqy@gmail.com';

export type UserRole = 'OWNER' | 'ADMIN' | 'MANAGER' | 'STAFF';
export type ProductStatus = 'available' | 'out_of_stock' | 'disabled';
export type PromoType = 'single' | 'set' | 'package' | 'special_price' | 'scheduled';
export type AuditEntityType =
  | 'product'
  | 'category'
  | 'promotion'
  | 'image'
  | 'user'
  | 'settings'
  | 'import'
  | 'supplier'
  | 'ingredient'
  | 'recipe'
  | 'budget'
  | 'purchase'
  | 'sale'
  | 'expense'
  | 'alert';

export interface UserAccountDoc {
  uid: string;
  username: string;
  email: string;
  displayName: string;
  role: UserRole;
  isActive: boolean;
  staffCanEditStock: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  updatedBy: string;
}

export interface CategoryDoc {
  id: string;
  nameTh: string;
  nameEn: string;
  description: string;
  imageUrl: string;
  icon: string;
  displayOrder: number;
  isActive: boolean;
  isRegulated: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  updatedBy: string;
}

export interface ProductDoc {
  id: string;
  categoryId: string;
  nameTh: string;
  nameEn: string;
  description: string;
  regularPrice: number;
  specialPrice: number | null;
  priceNote: string;
  imageUrl: string;
  status: ProductStatus;
  isVisibleOnWeb: boolean;
  isFeatured: boolean;
  isDeleted: boolean;
  displayOrder: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  updatedBy: string;
  updatedByName: string;
}

export interface PromotionDoc {
  id: string;
  titleTh: string;
  titleEn: string;
  description: string;
  promoType: PromoType;
  productIds: string[];
  regularPrice: number;
  promoPrice: number;
  startAt: string;
  endAt: string;
  isActive: boolean;
  isVisibleOnWeb: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  updatedBy: string;
}

export interface ProductImageDoc {
  id: string;
  title: string;
  url: string;
  categoryId: string;
  productId: string;
  isPublic: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  uploadedBy: string;
}

export interface ActivityLogDoc {
  id: string;
  actorUid: string;
  actorEmail: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entityType: AuditEntityType;
  entityId: string;
  entityName: string;
  oldValue: string;
  newValue: string;
  createdAt: Timestamp | null;
}

export interface SystemSettingsDoc {
  brandName: string;
  currency: 'THB';
  defaultLanguage: 'th' | 'en';
  ageVerificationEnabled: boolean;
  showRegulatedBeverages: boolean;
  allowStaffStockEdit: boolean;
  businessHoursTh: string;
  businessHoursEn: string;
  addressTh: string;
  addressEn: string;
  phoneNumber: string;
  lineOaUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  maxLoginAttempts: number;
  updatedAt: Timestamp | null;
  updatedBy: string;
}

export const DEFAULT_FIRESTORE_SYSTEM_SETTINGS: Omit<SystemSettingsDoc, 'updatedAt' | 'updatedBy'> = {
  brandName: 'LOFT BAR RAMA 5',
  currency: 'THB',
  defaultLanguage: 'th',
  ageVerificationEnabled: false,
  showRegulatedBeverages: true,
  allowStaffStockEdit: true,
  businessHoursTh: 'เปิดบริการทุกวัน 18:00–00:00 น.',
  businessHoursEn: 'Open Daily, 18:00–00:00',
  addressTh: '67 ถนนนครอินทร์ ตำบลตลาดขวัญ อำเภอเมืองนนทบุรี จังหวัดนนทบุรี 11000',
  addressEn: '67 Nakhon In Road, Talat Khwan, Mueang Nonthaburi, Nonthaburi 11000, Thailand',
  phoneNumber: '',
  lineOaUrl: '',
  instagramUrl: 'https://www.instagram.com/loftbarrama5/',
  facebookUrl: '',
  maxLoginAttempts: 5,
};
