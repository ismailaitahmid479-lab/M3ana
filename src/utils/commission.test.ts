import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PRICING_CONFIG,
  MAX_CARPOOL_SEATS,
  MOROCCO_FARE_GRID,
  calculateAutoRidePrice,
  calculateCommissionSplit,
  calculateMoroccoDistance,
  formatDuration,
  isCostSharingCompliant,
  maskIdentifier,
  validatePricingConfig,
  validateRideInput,
} from './commission';

test('commission split matches exact M3ana 50 DH example', () => {
  const res = calculateCommissionSplit(50, 1);
  assert.equal(res.totalAmount, 50);
  assert.equal(res.commissionAmount, 5);
  assert.equal(res.driverNetAmount, 45);
  assert.equal(res.commissionRate, 0.1);
});

test('commission split scales accurately for multiple seats', () => {
  const res = calculateCommissionSplit(85, 3);
  assert.equal(res.totalAmount, 255);
  assert.equal(res.commissionAmount, 26); // round(25.5) = 26
  assert.equal(res.driverNetAmount, 229);
  assert.equal(res.commissionAmount + res.driverNetAmount, res.totalAmount);
});

test('distance calculation uses real Moroccan corridor distances and fallback', () => {
  const casaRabat = calculateMoroccoDistance(
    33.5731,
    -7.5898,
    34.0209,
    -6.8416,
    'intercity',
    'Casablanca',
    'Rabat'
  );
  assert.equal(casaRabat.distanceKm, 88);
  assert.equal(casaRabat.isExactCorridor, true);
  assert.ok(casaRabat.estimatedMinutes >= 45 && casaRabat.estimatedMinutes <= 110);

  // Reverse direction matches identically
  const rabatCasa = calculateMoroccoDistance(
    34.0209,
    -6.8416,
    33.5731,
    -7.5898,
    'intercity',
    'Rabat',
    'Casablanca'
  );
  assert.equal(rabatCasa.distanceKm, 88);

  // Accented city name normalized safely
  const tangerFes = calculateMoroccoDistance(
    35.7595,
    -5.834,
    34.0181,
    -5.0078,
    'intercity',
    'Tanger',
    'Fès'
  );
  assert.equal(tangerFes.distanceKm, 305);

  // Same city daily commute defaults safely above 1 km
  const intra = calculateMoroccoDistance(33.5731, -7.5898, 33.574, -7.59, 'daily', 'Casablanca', 'Casablanca');
  assert.ok(intra.distanceKm >= 5);
});

test('automatic per-km pricing reacts to admin rate changes and enforces bounds', () => {
  // Default: 0.45 DH/km intercity, 0.80 DH/km daily, min 10 DH
  assert.equal(calculateAutoRidePrice(88, 'intercity', DEFAULT_PRICING_CONFIG), 40);
  assert.equal(calculateAutoRidePrice(240, 'intercity', DEFAULT_PRICING_CONFIG), 108);
  assert.equal(calculateAutoRidePrice(255, 'intercity', DEFAULT_PRICING_CONFIG), 115);
  assert.equal(calculateAutoRidePrice(9, 'daily', DEFAULT_PRICING_CONFIG), 10); // minFareDh floor
  assert.equal(calculateAutoRidePrice(15, 'daily', DEFAULT_PRICING_CONFIG), 12);

  // When admin changes intercityRatePerKm to 0.50 DH/km
  const updated = { ...DEFAULT_PRICING_CONFIG, intercityRatePerKm: 0.5 };
  assert.equal(calculateAutoRidePrice(88, 'intercity', updated), 44);
  assert.equal(calculateAutoRidePrice(240, 'intercity', updated), 120);

  // Legal cap prevents excessive prices even on ultra-long routes
  assert.equal(calculateAutoRidePrice(1200, 'intercity', DEFAULT_PRICING_CONFIG), 350);
});

test('validatePricingConfig enforces Moroccan carpooling limits', () => {
  assert.deepEqual(validatePricingConfig(DEFAULT_PRICING_CONFIG), {});
  const bad = validatePricingConfig({
    intercityRatePerKm: 2.5,
    dailyRatePerKm: 3.0,
    minFareDh: 2,
    maxPricePerSeatDh: 900,
    maxSeatsPerRide: 6,
  });
  assert.ok(bad.intercityRatePerKm);
  assert.ok(bad.dailyRatePerKm);
  assert.ok(bad.minFareDh);
  assert.ok(bad.maxPricePerSeatDh);
  assert.ok(bad.maxSeatsPerRide);
});

test('formatDuration renders clean French hours/minutes', () => {
  assert.equal(formatDuration(45), '45 min');
  assert.equal(formatDuration(120), '2h');
  assert.equal(formatDuration(155), '2h 35');
});

test('validateRideInput enforces max 4 passenger seats for carpooling compliance', () => {
  assert.equal(MAX_CARPOOL_SEATS, 4);
  const bad = validateRideInput({
    type: 'intercity',
    originCity: 'Casablanca',
    originDistrict: '',
    destinationCity: 'Casablanca',
    destinationDistrict: '',
    departureDate: '27/12/2026',
    departureTime: '9:00',
    seatsTotal: 5,
    pricePerSeat: 2,
    vehicleModel: '',
    notes: 'x'.repeat(450),
    isRecurring: true,
    recurringDays: [],
  });
  assert.ok(bad.destinationCity);
  assert.ok(bad.departureDate);
  assert.ok(bad.departureTime);
  assert.ok(bad.seatsTotal);
  assert.ok(bad.pricePerSeat);
  assert.ok(bad.vehicleModel);
  assert.ok(bad.notes);
  assert.ok(bad.recurringDays);

  const good = validateRideInput({
    type: 'intercity',
    originCity: 'Casablanca',
    originDistrict: 'Maârif',
    destinationCity: 'Rabat',
    destinationDistrict: 'Agdal',
    departureDate: '2026-12-28',
    departureTime: '08:30',
    seatsTotal: 4,
    pricePerSeat: 40,
    vehicleModel: 'Dacia Sandero',
    notes: 'Départ devant le Twin Center',
    isRecurring: false,
    recurringDays: [],
  });
  assert.deepEqual(good, {});
});

test('maskIdentifier hides sensitive digits while keeping last 4', () => {
  assert.equal(maskIdentifier('BE123456'), '****3456');
  assert.equal(maskIdentifier('1234'), '1234');
});

test('cost-sharing compliance flag detects prices above auto-computed rate', () => {
  assert.equal(isCostSharingCompliant(40, 88, 'intercity', DEFAULT_PRICING_CONFIG), true);
  assert.equal(isCostSharingCompliant(120, 88, 'intercity', DEFAULT_PRICING_CONFIG), false);
});

test('fare grid rows always yield valid auto-calculated prices and balanced commission', () => {
  assert.ok(MOROCCO_FARE_GRID.length >= 8);
  for (const row of MOROCCO_FARE_GRID) {
    const autoPrice = calculateAutoRidePrice(row.distanceKm, row.type, DEFAULT_PRICING_CONFIG);
    assert.ok(autoPrice >= DEFAULT_PRICING_CONFIG.minFareDh);
    assert.ok(autoPrice <= DEFAULT_PRICING_CONFIG.maxPricePerSeatDh);
    const split = calculateCommissionSplit(autoPrice, 1);
    assert.equal(split.commissionAmount + split.driverNetAmount, split.totalAmount);
  }
});


