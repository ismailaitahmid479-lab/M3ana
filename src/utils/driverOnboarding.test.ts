import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EMPTY_LEGAL_CHECKLIST,
  canDriverPublishRides,
  isLegalChecklistComplete,
  isSafeImageDataUrl,
  maskMoroccoPhone,
  normalizeMoroccoPhone,
  validateDriverApplication,
  verifyDemoOtpCode,
} from './driverOnboarding';
import { UserProfile } from '../types/m3ana';

const baseProfile: UserProfile = {
  uid: 'usr_1',
  displayName: 'Youssef Benali',
  role: 'driver',
  city: 'Casablanca',
  language: 'fr',
  driverVerified: false,
  driverVerificationStatus: 'pending',
  ratingAvg: 0,
  ratingCount: 0,
  suspended: false,
};

test('normalizeMoroccoPhone accepts valid Moroccan mobile formats', () => {
  assert.equal(normalizeMoroccoPhone('06 12 34 56 78'), '+212612345678');
  assert.equal(normalizeMoroccoPhone('+212 7 12-34-56-78'), '+212712345678');
  assert.equal(normalizeMoroccoPhone('00212612345678'), '+212612345678');
  assert.equal(normalizeMoroccoPhone('0522123456'), null); // landline
  assert.equal(normalizeMoroccoPhone('12345'), null);
});

test('maskMoroccoPhone conceals middle digits', () => {
  assert.equal(maskMoroccoPhone('0612345678'), '+212 6•• ••• •78');
  assert.equal(maskMoroccoPhone('invalid'), '+212 ••• ••• •••');
});

test('verifyDemoOtpCode requires exact 6-digit match', () => {
  assert.equal(verifyDemoOtpCode('482910', '482910'), true);
  assert.equal(verifyDemoOtpCode('482 910', '482910'), true);
  assert.equal(verifyDemoOtpCode('482911', '482910'), false);
  assert.equal(verifyDemoOtpCode('123', '123'), false);
});

test('canDriverPublishRides strictly blocks unverified, pending, needs_documents, rejected, and suspended drivers', () => {
  assert.equal(canDriverPublishRides(null, false), false);
  assert.equal(canDriverPublishRides({ ...baseProfile, driverVerificationStatus: 'none' }), false);
  assert.equal(canDriverPublishRides({ ...baseProfile, driverVerificationStatus: 'pending' }), false);
  assert.equal(canDriverPublishRides({ ...baseProfile, driverVerificationStatus: 'needs_documents' }), false);
  assert.equal(canDriverPublishRides({ ...baseProfile, driverVerificationStatus: 'rejected' }), false);
  assert.equal(
    canDriverPublishRides({ ...baseProfile, driverVerified: true, driverVerificationStatus: 'approved', suspended: true }),
    false
  );
  assert.equal(
    canDriverPublishRides({ ...baseProfile, driverVerified: true, driverVerificationStatus: 'approved' }),
    true
  );
  assert.equal(canDriverPublishRides(baseProfile, true), true); // admin
});

test('isSafeImageDataUrl allows bounded image data URLs and blocks scripts/SVG/oversized payloads', () => {
  assert.equal(isSafeImageDataUrl('data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2w=='), true);
  assert.equal(isSafeImageDataUrl('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isSafeImageDataUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageDataUrl(`data:image/jpeg;base64,${'A'.repeat(330_000)}`), false);
});

test('validateDriverApplication enforces phone verification, documents, extra requested docs, and legal checklist', () => {
  const missingErrors = validateDriverApplication({
    displayName: 'Youssef Benali',
    city: 'Rabat',
    address: 'Agdal',
    phone: '0612345678',
    phoneVerified: false,
    cinNumber: 'AB123456',
    licenseNumber: '24/123456',
    vehicleModel: 'Dacia Logan',
    vehicleColor: 'Gris',
    vehicleYear: 2021,
    vehiclePlate: '12345-A-6',
    uploadedDocs: ['profile_photo'],
    legalChecklist: EMPTY_LEGAL_CHECKLIST,
  });

  assert.ok(missingErrors.phoneVerified);
  assert.ok(missingErrors.license);
  assert.ok(missingErrors.carte_grise);
  assert.ok(missingErrors.insurance);
  assert.ok(missingErrors.legal);

  const validChecklist = {
    validLicense: true,
    validRegistration: true,
    validInsurance: true,
    nonProfitCarpool: true,
    dataPrivacyLaw0908: true,
  };
  assert.equal(isLegalChecklistComplete(validChecklist), true);

  const needsExtraErrors = validateDriverApplication({
    displayName: 'Youssef Benali',
    city: 'Rabat',
    address: 'Agdal',
    phone: '0612345678',
    phoneVerified: true,
    cinNumber: 'AB123456',
    licenseNumber: '24/123456',
    vehicleModel: 'Dacia Logan',
    vehicleColor: 'Gris',
    vehicleYear: 2021,
    vehiclePlate: '12345-A-6',
    uploadedDocs: ['profile_photo', 'license', 'carte_grise', 'insurance'],
    requestedDocs: ['extra_doc'],
    legalChecklist: validChecklist,
  });
  assert.ok(needsExtraErrors.extra_doc);

  const okErrors = validateDriverApplication({
    displayName: 'Youssef Benali',
    city: 'Rabat',
    address: 'Agdal',
    phone: '0612345678',
    phoneVerified: true,
    cinNumber: 'AB123456',
    licenseNumber: '24/123456',
    vehicleModel: 'Dacia Logan',
    vehicleColor: 'Gris',
    vehicleYear: 2021,
    vehiclePlate: '12345-A-6',
    uploadedDocs: ['profile_photo', 'license', 'carte_grise', 'insurance', 'extra_doc'],
    requestedDocs: ['extra_doc'],
    legalChecklist: validChecklist,
  });
  assert.equal(Object.keys(okErrors).length, 0);
});
