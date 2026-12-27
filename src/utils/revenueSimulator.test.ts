import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_PRICING_CONFIG } from './commission.ts';
import {
  buildRoutePresets,
  calculateMonthlyRevenueProjection,
} from './revenueSimulator.ts';

test('calculateMonthlyRevenueProjection matches exact 10% commission for 50 DH reference fare', () => {
  const res = calculateMonthlyRevenueProjection({
    ridesPerDay: 10,
    avgSeatsPerRide: 2,
    avgPricePerSeatDh: 50,
    pspFeeRatePct: 0,
    daysPerMonth: 30,
  });

  assert.equal(res.ridesPerMonth, 300);
  assert.equal(res.bookedSeatsPerMonth, 600);
  assert.equal(res.grossVolumePerMonthDh, 30000);
  assert.equal(res.commissionPerSeatDh, 5);
  assert.equal(res.driverNetPerSeatDh, 45);
  assert.equal(res.monthlyGrossCommissionDh, 3000);
  assert.equal(res.monthlyPspFeeEstimateDh, 0);
  assert.equal(res.monthlyNetRevenueDh, 3000);
  assert.equal(res.annualNetRevenueDh, 36000);
});

test('calculateMonthlyRevenueProjection deducts estimated PSP fee from gross commission without going negative', () => {
  const res = calculateMonthlyRevenueProjection({
    ridesPerDay: 20,
    avgSeatsPerRide: 2.5,
    avgPricePerSeatDh: 40,
    pspFeeRatePct: 1.5,
    daysPerMonth: 30,
  });

  // 20 * 30 = 600 rides, 600 * 2.5 = 1500 seats, 1500 * 40 = 60000 DH gross
  assert.equal(res.bookedSeatsPerMonth, 1500);
  assert.equal(res.grossVolumePerMonthDh, 60000);
  assert.equal(res.commissionPerSeatDh, 4);
  assert.equal(res.monthlyGrossCommissionDh, 6000);
  assert.equal(res.monthlyPspFeeEstimateDh, 900);
  assert.equal(res.monthlyNetRevenueDh, 5100);
  assert.equal(res.annualNetRevenueDh, 61200);

  const highFee = calculateMonthlyRevenueProjection({
    ridesPerDay: 5,
    avgSeatsPerRide: 1,
    avgPricePerSeatDh: 10,
    pspFeeRatePct: 10,
  });
  assert.equal(highFee.monthlyNetRevenueDh, 0);
});

test('buildRoutePresets reflects admin pricing config dynamically', () => {
  const presets = buildRoutePresets(DEFAULT_PRICING_CONFIG);
  assert.equal(presets.length, 4);
  const casaRabat = presets.find((p) => p.id === 'casa_rabat');
  assert.ok(casaRabat);
  assert.equal(casaRabat.pricePerSeatDh, 40);

  const higher = buildRoutePresets({
    ...DEFAULT_PRICING_CONFIG,
    intercityRatePerKm: 0.6,
  });
  const casaRabatHigher = higher.find((p) => p.id === 'casa_rabat');
  assert.ok(casaRabatHigher);
  assert.equal(casaRabatHigher.pricePerSeatDh, 53);
});
