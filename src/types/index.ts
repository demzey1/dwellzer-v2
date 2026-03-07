// DWELLZER — Shared TypeScript Types

import type {
  UserRole, UserTier, KycStatus, ListingStatus, ListingType,
  PropertyType, PropertyCategory, BookingStatus, EscrowStatus, AuctionStatus,
  MarketplaceItemType, LegalEntryType, OrderStatus, DisputeStatus,
  LocationPrecision,
} from "@prisma/client";

// ─────────────────────────────────────────
// AUTH & SESSION
// ─────────────────────────────────────────

export interface DwellzerUser {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  role: UserRole;
  tier: UserTier;
  kycStatus: KycStatus;
}

export interface DwellzerSession {
  user: DwellzerUser;
  expires: string;
}

export type TierLevel = 1 | 2 | 3 | 4 | 5;

export const TIER_LEVELS: Record<UserTier, TierLevel> = {
  DEALING: 1,
  REALTOR: 2,
  EXECUTIVE: 3,
  DIRECTOR: 4,
  LORD: 5,
};

// ─────────────────────────────────────────
// API RESPONSES
// ─────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

// ─────────────────────────────────────────
// REAL ESTATE
// ─────────────────────────────────────────

export interface RealEstateListingWithOwner {
  id: string;
  title: string;
  description: string;
  type: ListingType;
  propertyType: PropertyType;
  status: ListingStatus;
  isDemo: boolean;
  price: string;
  currency: string;
  address: string;
  city: string;
  state: string;
  country: string;
  locationLat: string | null;
  locationLng: string | null;
  locationLabel: string | null;
  locationPrecision: LocationPrecision;
  bedrooms: number | null;
  bathrooms: number | null;
  areaSqm: string | null;
  isFurnished: boolean;
  amenities: string[];
  images: string[];
  soldAt: Date | null;
  soldToUserId: string | null;
  publishedAt: Date | null;
  createdAt: Date;
  owner: {
    id: string;
    name: string | null;
    avatar: string | null;
    tier: UserTier;
  };
}

export interface RealEstateFilters {
  type?: ListingType;
  propertyType?: PropertyType;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  isFurnished?: boolean;
  page?: number;
  pageSize?: number;
}

export interface CreateListingInput {
  title: string;
  description: string;
  type: ListingType;
  propertyType: PropertyType;
  price: number;
  currency: string;
  address: string;
  city: string;
  state: string;
  country: string;
  bedrooms?: number;
  bathrooms?: number;
  areaSqm?: number;
  isFurnished: boolean;
  amenities: string[];
  locationLat?: number;
  locationLng?: number;
  locationLabel?: string;
  locationPrecision?: LocationPrecision;
}

// ─────────────────────────────────────────
// ORDERS
// ─────────────────────────────────────────

export interface OrderWithListing {
  id: string;
  status: OrderStatus;
  amount: string;
  currency: string;
  paystackRef: string | null;
  paidAt: Date | null;
  createdAt: Date;
  listing: {
    id: string;
    title: string;
    city: string;
    images: string[];
  };
  buyer: {
    id: string;
    name: string | null;
    email: string;
  };
}

// ─────────────────────────────────────────
// DISPUTES
// ─────────────────────────────────────────

export interface DisputeWithMessages {
  id: string;
  status: DisputeStatus;
  subject: string;
  description: string;
  orderId: string | null;
  listingId: string | null;
  resolvedAt: Date | null;
  resolution: string | null;
  createdAt: Date;
  user: {
    id: string;
    name: string | null;
    email: string;
  };
  messages: {
    id: string;
    content: string;
    isAdmin: boolean;
    createdAt: Date;
    author: { id: string; name: string | null };
  }[];
}

// ─────────────────────────────────────────
// BOOKINGS
// ─────────────────────────────────────────

export interface CreateBookingInput {
  checkIn: Date;
  checkOut: Date;
  guestCount: number;
  specialNotes?: string;
  hotelId?: string;
  hotelRoomId?: string;
  shortletId?: string;
}

export interface BookingWithDetails {
  id: string;
  status: BookingStatus;
  checkIn: Date;
  checkOut: Date;
  guestCount: number;
  totalAmount: string;
  currency: string;
  specialNotes: string | null;
  guest: { id: string; name: string | null; email: string };
  host: { id: string; name: string | null; email: string };
  hotel?: { id: string; name: string; address: string } | null;
  shortlet?: { id: string; title: string; address: string } | null;
  escrowTransaction?: { id: string; status: EscrowStatus } | null;
}

// ─────────────────────────────────────────
// AUCTIONS
// ─────────────────────────────────────────

export interface AuctionWithItem {
  id: string;
  status: AuctionStatus;
  startingPrice: string;
  reservePrice: string | null;
  currentBid: string | null;
  bidIncrement: string;
  currency: string;
  startTime: Date;
  endTime: Date;
  antiSnipeResets: number;
  winnerId: string | null;
  winningBid: string | null;
  item: {
    id: string;
    title: string;
    description: string;
    images: string[];
    category: string;
  };
  seller: { id: string; name: string | null };
  _count: { bids: number };
}

export interface BidEvent {
  auctionId: string;
  bidAmount: number;
  bidderId: string;
  bidderName: string;
  timestamp: Date;
  timeRemaining: number;
}

// ─────────────────────────────────────────
// ESCROW
// ─────────────────────────────────────────

export interface EscrowTransactionWithParties {
  id: string;
  status: EscrowStatus;
  amount: string;
  currency: string;
  disputeReason: string | null;
  resolvedAt: Date | null;
  releasedAt: Date | null;
  refundedAt: Date | null;
  createdAt: Date;
  buyer: { id: string; name: string | null; email: string };
  seller: { id: string; name: string | null; email: string };
}

// ─────────────────────────────────────────
// CHAT
// ─────────────────────────────────────────

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string | null;
  content: string;
  createdAt: Date;
}

export interface ChatRoom {
  id: string;
  participants: { userId: string; user: { name: string | null; avatar: string | null } }[];
  messages: ChatMessage[];
  _count: { messages: number };
}

// ─────────────────────────────────────────
// ADMIN
// ─────────────────────────────────────────

export type KycAction = "approve" | "reject" | "needs_more_info";
export type ListingModerationAction = "approve" | "reject" | "delist" | "relist" | "remove";

// ─────────────────────────────────────────
// FAB / NAVIGATION
// ─────────────────────────────────────────

export type Portal = "real-estate" | "hotels" | "shortlets" | "marketplace" | "legal";

export interface FABOption {
  label: string;
  href: string;
  icon: string;
}

// ─────────────────────────────────────────
// NEXT.JS PAGE PROPS
// ─────────────────────────────────────────

export type SearchParams = Record<string, string | string[] | undefined>;
