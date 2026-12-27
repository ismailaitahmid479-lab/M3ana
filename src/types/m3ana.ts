export type AppLanguage = 'fr' | 'ar' | 'darija';
export type UserRole = 'passenger' | 'driver' | 'admin';
export type RideType = 'intercity' | 'daily';
export type RideStatus = 'active' | 'full' | 'completed' | 'cancelled';
export type BookingStatus = 'confirmed' | 'cancelled' | 'completed';
export type VerificationStatus = 'none' | 'pending' | 'needs_documents' | 'approved' | 'rejected';
export type ReportStatus = 'open' | 'reviewing' | 'resolved' | 'dismissed';
export type DriverDocType = 'profile_photo' | 'license' | 'carte_grise' | 'insurance' | 'extra_doc';

export interface DriverDocumentRecord {
  docType: DriverDocType;
  driverId: string;
  fileName: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  dataUrl: string;
  sizeBytes: number;
  updatedAt?: unknown;
}

export interface LegalChecklist {
  validLicense: boolean;
  validRegistration: boolean;
  validInsurance: boolean;
  nonProfitCarpool: boolean;
  dataPrivacyLaw0908: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  city: string;
  language: AppLanguage;
  driverVerified: boolean;
  driverVerificationStatus: VerificationStatus;
  ratingAvg: number;
  ratingCount: number;
  vehicleModel?: string;
  vehicleColor?: string;
  vehicleYear?: number;
  bio?: string;
  suspended: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  phone?: string;
  phoneVerified?: boolean;
  phoneVerifiedAt?: unknown;
  cinNumber?: string;
  licenseNumber?: string;
  vehiclePlate?: string;
  address?: string;
  updatedAt?: unknown;
}

export interface Ride {
  id: string;
  driverId: string;
  driverName: string;
  driverPhoto?: string;
  driverVerified: boolean;
  driverRating: number;
  type: RideType;
  originCity: string;
  originDistrict: string;
  originLat: number;
  originLng: number;
  destinationCity: string;
  destinationDistrict: string;
  destinationLat: number;
  destinationLng: number;
  distanceKm: number;
  estimatedMinutes: number;
  departureDate: string; // YYYY-MM-DD
  departureTime: string; // HH:MM
  isRecurring: boolean;
  recurringDays: string[];
  seatsTotal: number;
  seatsAvailable: number;
  pricePerSeat: number;
  commissionRate: number; // 0.1
  vehicleModel: string;
  vehicleColor: string;
  rules: string[];
  notes: string;
  status: RideStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Booking {
  id: string;
  rideId: string;
  driverId: string;
  driverName: string;
  passengerId: string;
  passengerName: string;
  routeLabel: string;
  departureDate: string;
  departureTime: string;
  seats: number;
  pricePerSeat: number;
  totalAmount: number;
  commissionAmount: number;
  driverNetAmount: number;
  paymentMode: 'demo';
  paymentStatus: 'demo_paid' | 'demo_refunded';
  status: BookingStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  rideId: string;
  bookingId: string;
  driverId: string;
  passengerId: string;
  passengerName: string;
  rating: number;
  comment: string;
  createdAt?: unknown;
}

export interface Message {
  id: string;
  bookingId: string;
  rideId: string;
  senderId: string;
  senderName: string;
  recipientId: string;
  text: string;
  createdAt?: unknown;
}

export interface Report {
  id: string;
  reporterId: string;
  reporterName: string;
  targetType: 'ride' | 'user' | 'booking';
  targetId: string;
  reason: string;
  details: string;
  status: ReportStatus;
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LedgerEntry {
  id: string;
  bookingId: string;
  rideId: string;
  driverId: string;
  passengerId: string;
  routeLabel: string;
  grossAmount: number;
  commissionAmount: number;
  driverNetAmount: number;
  paymentMode: 'demo';
  status: 'recorded' | 'reversed';
  createdAt?: unknown;
}

export interface VerificationRequest {
  id: string;
  driverId: string;
  driverName: string;
  city: string;
  phoneMasked?: string;
  phoneVerified?: boolean;
  vehicleModel: string;
  vehicleColor?: string;
  vehicleYear: number;
  vehiclePlateMasked: string;
  cinLast4: string;
  licenseLast4: string;
  uploadedDocs?: DriverDocType[];
  requestedDocs?: DriverDocType[];
  legalAccepted?: boolean;
  note?: string;
  status: 'pending' | 'needs_documents' | 'approved' | 'rejected';
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MoroccoCity {
  name: string;
  nameAr: string;
  region: string;
  lat: number;
  lng: number;
  districts: string[];
}

export interface PricingConfig {
  intercityRatePerKm: number; // DH/km set by admin (e.g. 0.45)
  dailyRatePerKm: number; // DH/km set by admin (e.g. 0.80)
  minFareDh: number; // Minimum fare per seat (e.g. 10 DH)
  maxPricePerSeatDh: number; // Legal cost-sharing cap per seat (e.g. 350 DH)
  maxSeatsPerRide: number; // Moroccan carpooling cap (max 4 passenger seats)
  updatedBy?: string;
  updatedAt?: unknown;
}

export type ActiveView = 'explore' | 'map' | 'passenger' | 'driver' | 'admin';
