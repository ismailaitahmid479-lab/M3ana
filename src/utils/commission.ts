import { PricingConfig, RideType } from '../types/m3ana';

export const COMMISSION_RATE = 0.1;
export const MAX_CARPOOL_SEATS = 4;

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  intercityRatePerKm: 0.45,
  dailyRatePerKm: 0.8,
  minFareDh: 10,
  maxPricePerSeatDh: 350,
  maxSeatsPerRide: MAX_CARPOOL_SEATS,
};

export interface CommissionBreakdown {
  seats: number;
  pricePerSeat: number;
  totalAmount: number;
  commissionAmount: number;
  driverNetAmount: number;
  commissionRate: number;
}

/**
 * Calculates the M3ana 10% driver-paid commission split.
 * The passenger ONLY sees totalAmount / pricePerSeat.
 * Example: 1 seat at 50 DH -> total 50 DH, M3ana 5 DH, driver net 45 DH.
 */
export function calculateCommissionSplit(pricePerSeat: number, seats: number = 1): CommissionBreakdown {
  const safeSeats = Math.max(1, Math.floor(seats));
  const safePrice = Math.max(0, Math.round(pricePerSeat));
  const totalAmount = safePrice * safeSeats;
  const commissionAmount = Math.round(totalAmount * COMMISSION_RATE);
  const driverNetAmount = totalAmount - commissionAmount;

  return {
    seats: safeSeats,
    pricePerSeat: safePrice,
    totalAmount,
    commissionAmount,
    driverNetAmount,
    commissionRate: COMMISSION_RATE,
  };
}

/**
 * Real Moroccan highway / main road distances (km) between major cities.
 * Used ahead of the Haversine road-factor estimate so prices reflect real routes.
 */
const KNOWN_CORRIDOR_DISTANCES_KM: Record<string, number> = {
  'casablanca|rabat': 88,
  'casablanca|mohammedia': 28,
  'casablanca|settat': 74,
  'casablanca|berrechid': 42,
  'casablanca|el jadida': 98,
  'casablanca|kenitra': 134,
  'casablanca|khouribga': 123,
  'casablanca|beni mellal': 215,
  'casablanca|marrakech': 240,
  'casablanca|safi': 250,
  'casablanca|essaouira': 365,
  'casablanca|agadir': 460,
  'casablanca|meknes': 245,
  'casablanca|fes': 295,
  'casablanca|tanger': 340,
  'casablanca|tetouan': 365,
  'casablanca|oujda': 610,
  'rabat|sale': 12,
  'rabat|temara': 14,
  'rabat|kenitra': 48,
  'rabat|mohammedia': 62,
  'rabat|marrakech': 325,
  'rabat|meknes': 155,
  'rabat|fes': 207,
  'rabat|tanger': 252,
  'rabat|tetouan': 278,
  'rabat|agadir': 545,
  'rabat|oujda': 520,
  'sale|rabat': 12,
  'tanger|tetouan': 64,
  'tanger|larache': 88,
  'tanger|chefchaouen': 115,
  'tanger|kenitra': 205,
  'tanger|meknes': 270,
  'tanger|fes': 305,
  'tanger|al hoceima': 290,
  'tetouan|chefchaouen': 62,
  'tetouan|al hoceima': 230,
  'fes|meknes': 65,
  'fes|ifrane': 64,
  'fes|taza': 120,
  'fes|oujda': 330,
  'fes|marrakech': 530,
  'fes|errachidia': 340,
  'meknes|ifrane': 68,
  'marrakech|agadir': 255,
  'marrakech|essaouira': 178,
  'marrakech|safi': 156,
  'marrakech|ouarzazate': 198,
  'marrakech|beni mellal': 195,
  'essaouira|safi': 132,
  'essaouira|agadir': 175,
  'agadir|taroudant': 84,
  'agadir|guelmim': 200,
  'oujda|nador': 135,
  'laayoune|dakhla': 530,
};

function normalizeCityKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Computes real Moroccan road distance (using known highway/road distances first,
 * falling back to Haversine * 1.26 road factor) and estimated travel duration in minutes.
 */
export function calculateMoroccoDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
  type: RideType = 'intercity',
  originCity: string = '',
  destinationCity: string = ''
): { distanceKm: number; estimatedMinutes: number; isExactCorridor: boolean } {
  let roadKm = 0;
  let isExactCorridor = false;

  if (originCity && destinationCity) {
    const a = normalizeCityKey(originCity);
    const b = normalizeCityKey(destinationCity);
    if (a !== b) {
      const k1 = `${a}|${b}`;
      const k2 = `${b}|${a}`;
      if (k1 in KNOWN_CORRIDOR_DISTANCES_KM) {
        roadKm = KNOWN_CORRIDOR_DISTANCES_KM[k1];
        isExactCorridor = true;
      } else if (k2 in KNOWN_CORRIDOR_DISTANCES_KM) {
        roadKm = KNOWN_CORRIDOR_DISTANCES_KM[k2];
        isExactCorridor = true;
      }
    }
  }

  if (roadKm === 0) {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const straightKm = R * c;
    roadKm = straightKm < 2 ? 10 : Math.round(straightKm * 1.26);
  }

  const boundedKm = Math.max(1, Math.min(2500, roadKm));
  const avgSpeedKmh = type === 'daily' || boundedKm <= 35 ? 36 : 92;
  const estimatedMinutes = Math.max(10, Math.round((boundedKm / avgSpeedKmh) * 60));

  return {
    distanceKm: boundedKm,
    estimatedMinutes: Math.max(5, Math.min(3000, estimatedMinutes)),
    isExactCorridor,
  };
}

/**
 * Automatic price calculation strictly governed by the admin's per-km tariff.
 * Drivers cannot override this value.
 */
export function calculateAutoRidePrice(
  distanceKm: number,
  type: RideType = 'intercity',
  pricing: PricingConfig = DEFAULT_PRICING_CONFIG
): number {
  const safeKm = Math.max(1, Math.min(2500, distanceKm));
  const rate =
    type === 'daily' || safeKm <= 25
      ? Math.max(0.3, Math.min(1.5, pricing.dailyRatePerKm))
      : Math.max(0.2, Math.min(0.9, pricing.intercityRatePerKm));
  const raw = Math.round(safeKm * rate);
  const floor = Math.max(5, Math.round(pricing.minFareDh || 10));
  const ceil = Math.max(floor, Math.min(400, Math.round(pricing.maxPricePerSeatDh || 350)));
  return Math.max(floor, Math.min(ceil, raw));
}

export function validatePricingConfig(cfg: PricingConfig): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!Number.isFinite(cfg.intercityRatePerKm) || cfg.intercityRatePerKm < 0.2 || cfg.intercityRatePerKm > 0.9) {
    errors.intercityRatePerKm = 'Tarif interurbain entre 0,20 et 0,90 DH/km (cadre covoiturage non lucratif).';
  }
  if (!Number.isFinite(cfg.dailyRatePerKm) || cfg.dailyRatePerKm < 0.3 || cfg.dailyRatePerKm > 1.5) {
    errors.dailyRatePerKm = 'Tarif quotidien entre 0,30 et 1,50 DH/km.';
  }
  if (!Number.isFinite(cfg.minFareDh) || cfg.minFareDh < 5 || cfg.minFareDh > 25) {
    errors.minFareDh = 'Tarif minimum entre 5 DH et 25 DH.';
  }
  if (!Number.isFinite(cfg.maxPricePerSeatDh) || cfg.maxPricePerSeatDh < 40 || cfg.maxPricePerSeatDh > 400) {
    errors.maxPricePerSeatDh = 'Plafond par place entre 40 DH et 400 DH.';
  }
  if (!Number.isFinite(cfg.maxSeatsPerRide) || cfg.maxSeatsPerRide < 1 || cfg.maxSeatsPerRide > MAX_CARPOOL_SEATS) {
    errors.maxSeatsPerRide = `Nombre de places autorisé entre 1 et ${MAX_CARPOOL_SEATS} (réglementation covoiturage).`;
  }
  return errors;
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m.toString().padStart(2, '0')}`;
}

export interface RideFormInput {
  type: RideType;
  originCity: string;
  originDistrict: string;
  destinationCity: string;
  destinationDistrict: string;
  departureDate: string;
  departureTime: string;
  seatsTotal: number;
  pricePerSeat: number;
  vehicleModel: string;
  notes: string;
  isRecurring: boolean;
  recurringDays: string[];
}

export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_REGEX = /^\d{2}:\d{2}$/;

export function validateRideInput(
  input: RideFormInput,
  pricing: PricingConfig = DEFAULT_PRICING_CONFIG
): Record<string, string> {
  const errors: Record<string, string> = {};
  const maxSeats = Math.max(1, Math.min(MAX_CARPOOL_SEATS, Math.floor(pricing.maxSeatsPerRide || MAX_CARPOOL_SEATS)));

  if (!input.originCity || input.originCity.trim().length < 2 || input.originCity.length > 60) {
    errors.originCity = 'Veuillez sélectionner une ville de départ.';
  }
  if (!input.destinationCity || input.destinationCity.trim().length < 2 || input.destinationCity.length > 60) {
    errors.destinationCity = 'Veuillez sélectionner une ville d’arrivée.';
  }
  if (
    input.type === 'intercity' &&
    input.originCity &&
    input.destinationCity &&
    input.originCity.trim().toLowerCase() === input.destinationCity.trim().toLowerCase()
  ) {
    errors.destinationCity = 'Choisissez une ville différente ou passez en trajet quotidien.';
  }
  if (!DATE_REGEX.test(input.departureDate)) {
    errors.departureDate = 'Format de date invalide (AAAA-MM-JJ).';
  }
  if (!TIME_REGEX.test(input.departureTime)) {
    errors.departureTime = 'Format d’heure invalide (HH:MM).';
  }
  if (!Number.isFinite(input.seatsTotal) || input.seatsTotal < 1 || input.seatsTotal > maxSeats) {
    errors.seatsTotal = `Nombre de places entre 1 et ${maxSeats} (limite légale du covoiturage).`;
  }
  if (!Number.isFinite(input.pricePerSeat) || input.pricePerSeat < 5 || input.pricePerSeat > 400) {
    errors.pricePerSeat = 'Prix automatique hors plage autorisée (5 DH – 400 DH).';
  }
  if (!input.vehicleModel || input.vehicleModel.trim().length < 2 || input.vehicleModel.length > 80) {
    errors.vehicleModel = 'Indiquez le modèle de votre véhicule.';
  }
  if (input.notes.length > 400) {
    errors.notes = 'Notes limitées à 400 caractères.';
  }
  if (input.isRecurring && input.recurringDays.length === 0) {
    errors.recurringDays = 'Sélectionnez au moins un jour pour un trajet régulier.';
  }
  return errors;
}

export function maskIdentifier(raw: string): string {
  const clean = raw.trim().replace(/\s+/g, '');
  if (clean.length <= 4) return clean || '****';
  return `${'*'.repeat(Math.min(6, clean.length - 4))}${clean.slice(-4)}`;
}

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return sanitizeId(`${prefix}_${ts}_${rand}`);
}

/**
 * Checks whether a per-seat price respects the admin-controlled automatic cap
 * and non-profit Moroccan carpooling ceiling.
 */
export function isCostSharingCompliant(
  pricePerSeat: number,
  distanceKm: number,
  type: RideType = 'intercity',
  pricing: PricingConfig = DEFAULT_PRICING_CONFIG
): boolean {
  const autoPrice = calculateAutoRidePrice(distanceKm, type, pricing);
  const maxAllowed = Math.min(pricing.maxPricePerSeatDh || 350, autoPrice + 5);
  return pricePerSeat <= maxAllowed;
}

export interface MarketFareRow {
  id: string;
  from: string;
  to: string;
  type: RideType;
  distanceKm: number;
  labelFr: string;
  labelAr: string;
}

export const MOROCCO_FARE_GRID: MarketFareRow[] = [
  {
    id: 'casa-rabat',
    from: 'Casablanca',
    to: 'Rabat',
    type: 'intercity',
    distanceKm: 88,
    labelFr: 'Casablanca – Rabat',
    labelAr: 'الدار البيضاء – الرباط',
  },
  {
    id: 'casa-marrakech',
    from: 'Casablanca',
    to: 'Marrakech',
    type: 'intercity',
    distanceKm: 240,
    labelFr: 'Casablanca – Marrakech',
    labelAr: 'الدار البيضاء – مراكش',
  },
  {
    id: 'rabat-marrakech',
    from: 'Rabat',
    to: 'Marrakech',
    type: 'intercity',
    distanceKm: 325,
    labelFr: 'Rabat – Marrakech',
    labelAr: 'الرباط – مراكش',
  },
  {
    id: 'tanger-fes',
    from: 'Tanger',
    to: 'Fès',
    type: 'intercity',
    distanceKm: 305,
    labelFr: 'Tanger – Fès',
    labelAr: 'طنجة – فاس',
  },
  {
    id: 'agadir-marrakech',
    from: 'Agadir',
    to: 'Marrakech',
    type: 'intercity',
    distanceKm: 255,
    labelFr: 'Agadir – Marrakech',
    labelAr: 'أكادير – مراكش',
  },
  {
    id: 'casa-tanger',
    from: 'Casablanca',
    to: 'Tanger',
    type: 'intercity',
    distanceKm: 340,
    labelFr: 'Casablanca – Tanger',
    labelAr: 'الدار البيضاء – طنجة',
  },
  {
    id: 'casa-fes',
    from: 'Casablanca',
    to: 'Fès',
    type: 'intercity',
    distanceKm: 295,
    labelFr: 'Casablanca – Fès',
    labelAr: 'الدار البيضاء – فاس',
  },
  {
    id: 'tetouan-tanger',
    from: 'Tétouan',
    to: 'Tanger',
    type: 'intercity',
    distanceKm: 64,
    labelFr: 'Tétouan – Tanger',
    labelAr: 'تطوان – طنجة',
  },
  {
    id: 'essaouira-safi',
    from: 'Essaouira',
    to: 'Safi',
    type: 'intercity',
    distanceKm: 132,
    labelFr: 'Essaouira – Safi',
    labelAr: 'الصويرة – آسفي',
  },
  {
    id: 'daily-urban',
    from: 'Casablanca',
    to: 'Casablanca',
    type: 'daily',
    distanceKm: 12,
    labelFr: 'Trajet quotidien urbain (12 km)',
    labelAr: 'تنقل يومي داخل المدينة (12 كلم)',
  },
];


