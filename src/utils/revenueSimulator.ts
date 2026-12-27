import { PricingConfig } from '../types/m3ana';
import { calculateAutoRidePrice, calculateCommissionSplit } from './commission';

export interface RevenueSimulatorInput {
  ridesPerDay: number;
  avgSeatsPerRide: number;
  avgPricePerSeatDh: number;
  pspFeeRatePct: number; // e.g. 1.5 for 1.5%
  daysPerMonth?: number;
}

export interface RevenueSimulationResult {
  ridesPerMonth: number;
  bookedSeatsPerMonth: number;
  grossVolumePerMonthDh: number;
  commissionPerSeatDh: number;
  driverNetPerSeatDh: number;
  monthlyGrossCommissionDh: number;
  monthlyPspFeeEstimateDh: number;
  monthlyNetRevenueDh: number;
  annualNetRevenueDh: number;
}

export interface RouteFarePreset {
  id: string;
  label: string;
  distanceKm: number;
  pricePerSeatDh: number;
}

export const SIMULATION_SCENARIO_RIDES_PER_DAY = [
  { id: 'launch', label: 'Lancement', ridesPerDay: 10 },
  { id: 'growth', label: 'Croissance', ridesPerDay: 50 },
  { id: 'regional', label: 'Régional', ridesPerDay: 150 },
  { id: 'national', label: 'National', ridesPerDay: 400 },
] as const;

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

export function buildRoutePresets(pricingConfig: PricingConfig): RouteFarePreset[] {
  return [
    {
      id: 'daily_12',
      label: 'Quotidien (12 km)',
      distanceKm: 12,
      pricePerSeatDh: calculateAutoRidePrice(12, 'daily', pricingConfig),
    },
    {
      id: 'casa_rabat',
      label: 'Casablanca – Rabat',
      distanceKm: 88,
      pricePerSeatDh: calculateAutoRidePrice(88, 'intercity', pricingConfig),
    },
    {
      id: 'agadir_marrakech',
      label: 'Agadir – Marrakech',
      distanceKm: 255,
      pricePerSeatDh: calculateAutoRidePrice(255, 'intercity', pricingConfig),
    },
    {
      id: 'rabat_marrakech',
      label: 'Rabat – Marrakech',
      distanceKm: 325,
      pricePerSeatDh: calculateAutoRidePrice(325, 'intercity', pricingConfig),
    },
  ];
}

export function calculateMonthlyRevenueProjection(
  input: RevenueSimulatorInput
): RevenueSimulationResult {
  const ridesPerDay = clamp(Math.round(input.ridesPerDay), 0, 10000);
  const avgSeatsPerRide = clamp(input.avgSeatsPerRide, 1, 4);
  const avgPricePerSeatDh = clamp(Math.round(input.avgPricePerSeatDh), 5, 400);
  const pspFeeRatePct = clamp(input.pspFeeRatePct, 0, 10);
  const daysPerMonth = clamp(Math.round(input.daysPerMonth ?? 30), 1, 31);

  const perSeatSplit = calculateCommissionSplit(avgPricePerSeatDh, 1);
  const ridesPerMonth = ridesPerDay * daysPerMonth;
  const bookedSeatsPerMonth = Math.round(ridesPerMonth * avgSeatsPerRide);
  const grossVolumePerMonthDh = Math.round(bookedSeatsPerMonth * avgPricePerSeatDh);

  // Use the exact 10% rounded commission per seat to stay consistent with platform bookings
  const monthlyGrossCommissionDh = Math.round(bookedSeatsPerMonth * perSeatSplit.commissionAmount);
  const monthlyPspFeeEstimateDh = Math.round(
    grossVolumePerMonthDh * (pspFeeRatePct / 100)
  );
  const monthlyNetRevenueDh = Math.max(0, monthlyGrossCommissionDh - monthlyPspFeeEstimateDh);
  const annualNetRevenueDh = monthlyNetRevenueDh * 12;

  return {
    ridesPerMonth,
    bookedSeatsPerMonth,
    grossVolumePerMonthDh,
    commissionPerSeatDh: perSeatSplit.commissionAmount,
    driverNetPerSeatDh: perSeatSplit.driverNetAmount,
    monthlyGrossCommissionDh,
    monthlyPspFeeEstimateDh,
    monthlyNetRevenueDh,
    annualNetRevenueDh,
  };
}
