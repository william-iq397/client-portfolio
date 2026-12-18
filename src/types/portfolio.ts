export type AspectRatioPreset = 'original' | '1:1' | '4:5' | '3:2' | '16:9' | 'custom';

export interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CropSettings {
  aspectRatio: AspectRatioPreset;
  customWidth?: number;
  customHeight?: number;
  zoom: number;
  crop: { x: number; y: number };
  croppedAreaPixels?: CropArea;
  croppedAreaPercentages?: CropArea;
  objectFit: 'cover' | 'contain';
}

export interface FocalPoint {
  x: number; // 0 to 100
  y: number; // 0 to 100
}

export interface MediaAsset {
  id: string;
  source: 'drive' | 'local';
  driveFileId?: string;
  driveFolderId?: string;
  originalUrl: string;
  fileName: string;
  mimeType?: string;
  alt: string;
  width: number;
  height: number;
  cropSettings?: CropSettings;
  focalPoint?: FocalPoint;
  sortOrder: number;
  isPublic: boolean;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type LayoutBlockType =
  | 'full-width'
  | 'two-up'
  | 'three-column'
  | 'asymmetric-grid'
  | 'text-alongside'
  | 'hero-plus-supporting';

export type SpacingScale = 'none' | 'compact' | 'standard' | 'generous';

export interface LayoutImageItem {
  imageId: string;
  driveFileId?: string;
  mimeType?: string;
  url: string;
  alt: string;
  caption?: string;
  widthMode: 'full' | 'contained' | 'custom';
  customWidth?: string;
  customHeight?: string;
  aspectRatio: AspectRatioPreset;
  alignment: 'left' | 'center' | 'right';
  objectFit: 'cover' | 'contain';
  objectPosition: string;
  focalPoint?: FocalPoint;
  cropSettings?: CropSettings;
}

export interface LayoutBlock {
  id: string;
  layoutType: LayoutBlockType;
  images: LayoutImageItem[];
  textHeading?: string;
  textBody?: string;
  textPosition?: 'left' | 'right';
  spacingTop: SpacingScale;
  spacingBottom: SpacingScale;
  background: string;
}

export interface ProjectMediaRef {
  id: string;
  driveFileId?: string;
  mimeType?: string;
  originalUrl: string;
  alt: string;
  width: number;
  height: number;
  cropSettings?: CropSettings;
  focalPoint?: FocalPoint;
  sortOrder: number;
}

export type GridSpanVariant = 'wide' | 'tall' | 'standard' | 'editorial';

export interface Project {
  id: string;
  title: string;
  slug: string;
  subtitle?: string;
  description: string;
  brief?: string;
  categoryIds: string[];
  client: string;
  year: string;
  services: string[];
  coverImageUrl?: string;
  coverMediaId?: string;
  coverAspectRatio?: string;
  gridSpan?: GridSpanVariant;
  featured: boolean;
  published: boolean;
  sortOrder: number;
  media: ProjectMediaRef[];
  layout: LayoutBlock[];
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ServiceItem {
  id: string;
  number: string;
  title: string;
  description: string;
  deliverables: string[];
}

export interface HomepageContent {
  heroKicker?: string;
  heroHeading: string;
  heroSubtitle: string;
  heroPrimaryCtaLabel?: string;
  heroSecondaryCtaLabel?: string;
  philosophyLabel?: string;
  philosophyStatement: string;
  featuredKicker?: string;
  featuredSectionTitle?: string;
  featuredProjectIds?: string[];
  workKicker?: string;
  workTitle?: string;
  aboutPreviewHeading?: string;
  aboutPreviewBody?: string;
  servicesKicker?: string;
  servicesHeading?: string;
  services: ServiceItem[];
  contactKicker?: string;
  contactHeading?: string;
  contactSubcopy?: string;
  contactAvailability?: string;
  updatedAt?: unknown;
}

export interface ExperienceItem {
  id: string;
  period: string;
  role: string;
  studio: string;
  location: string;
}

export interface AboutContent {
  sectionKicker?: string;
  portraitUrl: string;
  portraitMediaId?: string;
  headline: string;
  biography: string;
  philosophy: string;
  experience: ExperienceItem[];
  skills: string[];
  tools: string[];
  clients: string[];
  updatedAt?: unknown;
}

export interface SiteSettings {
  designerName: string;
  studioName: string;
  logoText: string;
  logoImageUrl?: string;
  email: string;
  phone?: string;
  whatsapp?: string;
  instagramUrl?: string;
  behanceUrl?: string;
  linkedinUrl?: string;
  location?: string;
  footerNote?: string;
  seoTitle: string;
  seoDescription: string;
  ogImageUrl?: string;
  seoKeywords?: string;
  canonicalUrl?: string;
  faviconUrl?: string;
  twitterHandle?: string;
  seoLocale?: string;
  allowIndexing?: boolean;
  driveFolderId?: string;
  driveFolderName?: string;
  updatedAt?: unknown;
}

export interface DriveFolder {
  id: string;
  name: string;
  modifiedTime?: string;
}

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  imageMediaMetadata?: {
    width?: number;
    height?: number;
  };
  videoMediaMetadata?: {
    width?: number;
    height?: number;
    durationMillis?: string;
  };
  thumbnailLink?: string;
  webViewLink?: string;
  modifiedTime?: string;
  parents?: string[];
}
