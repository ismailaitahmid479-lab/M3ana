import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  AppLanguage,
  Booking,
  DriverDocType,
  DriverDocumentRecord,
  LedgerEntry,
  Message,
  PricingConfig,
  Report,
  Review,
  Ride,
  UserPrivateInfo,
  UserProfile,
  VerificationRequest,
} from '../types/m3ana';
import {
  ADMIN_OWNER_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  DEFAULT_PRICING_CONFIG,
  MAX_CARPOOL_SEATS,
  calculateAutoRidePrice,
  calculateCommissionSplit,
  calculateMoroccoDistance,
  generateSafeId,
  maskIdentifier,
} from '../utils/commission';
import {
  isSafeImageDataUrl,
  maskMoroccoPhone,
  normalizeMoroccoPhone,
} from '../utils/driverOnboarding';

export async function ensureUserProfile(
  authUser: User,
  language: AppLanguage
): Promise<UserProfile> {
  const path = `users/${authUser.uid}`;
  try {
    const ref = doc(db, 'users', authUser.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const isOwnerAdmin =
      authUser.email?.toLowerCase() === ADMIN_OWNER_EMAIL &&
      authUser.emailVerified === true;

    const newProfile: UserProfile = {
      uid: authUser.uid,
      displayName: (authUser.displayName || 'Voyageur M3ana').slice(0, 80),
      photoURL: authUser.photoURL || '',
      role: 'passenger',
      city: 'Casablanca',
      language,
      driverVerified: false,
      driverVerificationStatus: 'none',
      ratingAvg: 0,
      ratingCount: 0,
      vehicleModel: '',
      vehicleColor: '',
      bio: '',
      suspended: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, newProfile);

    // Store private PII strictly in isolated subcollection
    const privateRef = doc(db, 'users', authUser.uid, 'private', 'info');
    const privateInfo: UserPrivateInfo = {
      uid: authUser.uid,
      email: authUser.email || '',
      updatedAt: serverTimestamp(),
    };
    await setDoc(privateRef, privateInfo);

    return {
      ...newProfile,
      role: isOwnerAdmin ? 'admin' : newProfile.role,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPublicRides(): Promise<Ride[]> {
  try {
    const q = query(
      collection(db, 'rides'),
      where('status', '==', 'active'),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs
      .filter((d) => !d.id.startsWith('demo_'))
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Ride, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'rides');
  }
}

export async function fetchPublicReviews(): Promise<Review[]> {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('rating', '>=', 1),
      where('rating', '<=', 5),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}

export async function fetchMyDriverRides(uid: string): Promise<Ride[]> {
  try {
    const q = query(
      collection(db, 'rides'),
      where('driverId', '==', uid),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Ride, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'rides');
  }
}

export async function fetchPricingConfig(): Promise<PricingConfig> {
  const path = 'settings/pricing';
  try {
    const snap = await getDoc(doc(db, 'settings', 'pricing'));
    if (!snap.exists()) {
      return { ...DEFAULT_PRICING_CONFIG };
    }
    const data = snap.data() as Partial<PricingConfig>;
    return {
      intercityRatePerKm:
        typeof data.intercityRatePerKm === 'number'
          ? data.intercityRatePerKm
          : DEFAULT_PRICING_CONFIG.intercityRatePerKm,
      dailyRatePerKm:
        typeof data.dailyRatePerKm === 'number'
          ? data.dailyRatePerKm
          : DEFAULT_PRICING_CONFIG.dailyRatePerKm,
      minFareDh:
        typeof data.minFareDh === 'number'
          ? data.minFareDh
          : DEFAULT_PRICING_CONFIG.minFareDh,
      maxPricePerSeatDh:
        typeof data.maxPricePerSeatDh === 'number'
          ? data.maxPricePerSeatDh
          : DEFAULT_PRICING_CONFIG.maxPricePerSeatDh,
      maxSeatsPerRide:
        typeof data.maxSeatsPerRide === 'number'
          ? Math.max(1, Math.min(MAX_CARPOOL_SEATS, data.maxSeatsPerRide))
          : MAX_CARPOOL_SEATS,
      updatedBy: data.updatedBy,
      updatedAt: data.updatedAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function adminUpdatePricingConfig(
  adminUid: string,
  config: PricingConfig
): Promise<PricingConfig> {
  const path = 'settings/pricing';
  try {
    const payload: PricingConfig = {
      intercityRatePerKm: Number(config.intercityRatePerKm.toFixed(2)),
      dailyRatePerKm: Number(config.dailyRatePerKm.toFixed(2)),
      minFareDh: Math.round(config.minFareDh),
      maxPricePerSeatDh: Math.round(config.maxPricePerSeatDh),
      maxSeatsPerRide: Math.max(1, Math.min(MAX_CARPOOL_SEATS, Math.round(config.maxSeatsPerRide))),
      updatedBy: adminUid.slice(0, 128),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'settings', 'pricing'), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function publishRide(
  rideData: Omit<Ride, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'commissionRate' | 'seatsAvailable' | 'pricePerSeat'>,
  pricingConfig: PricingConfig = DEFAULT_PRICING_CONFIG
): Promise<Ride> {
  const rideId = generateSafeId('ride');
  const path = `rides/${rideId}`;
  try {
    // Recompute real road distance & authoritative price strictly from admin per-km rate
    const route = calculateMoroccoDistance(
      rideData.originLat,
      rideData.originLng,
      rideData.destinationLat,
      rideData.destinationLng,
      rideData.type,
      rideData.originCity,
      rideData.destinationCity
    );
    const autoPrice = calculateAutoRidePrice(route.distanceKm, rideData.type, pricingConfig);
    const maxSeats = Math.max(1, Math.min(MAX_CARPOOL_SEATS, pricingConfig.maxSeatsPerRide || MAX_CARPOOL_SEATS));
    const boundedSeats = Math.max(1, Math.min(maxSeats, Math.floor(rideData.seatsTotal)));

    const payload = {
      driverId: rideData.driverId,
      driverName: rideData.driverName.slice(0, 80),
      driverPhoto: (rideData.driverPhoto || '').slice(0, 400),
      driverVerified: rideData.driverVerified,
      driverRating: rideData.driverRating,
      type: rideData.type,
      originCity: rideData.originCity.slice(0, 60),
      originDistrict: rideData.originDistrict.slice(0, 80),
      originLat: rideData.originLat,
      originLng: rideData.originLng,
      destinationCity: rideData.destinationCity.slice(0, 60),
      destinationDistrict: rideData.destinationDistrict.slice(0, 80),
      destinationLat: rideData.destinationLat,
      destinationLng: rideData.destinationLng,
      distanceKm: route.distanceKm,
      estimatedMinutes: route.estimatedMinutes,
      departureDate: rideData.departureDate,
      departureTime: rideData.departureTime,
      isRecurring: rideData.isRecurring,
      recurringDays: rideData.recurringDays.slice(0, 7),
      seatsTotal: boundedSeats,
      seatsAvailable: boundedSeats,
      pricePerSeat: autoPrice,
      commissionRate: 0.1,
      vehicleModel: rideData.vehicleModel.slice(0, 80),
      vehicleColor: rideData.vehicleColor.slice(0, 40),
      rules: rideData.rules.slice(0, 8),
      notes: rideData.notes.slice(0, 400),
      status: 'active' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'rides', rideId), payload);
    return { id: rideId, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createDemoBooking(
  ride: Ride,
  passenger: UserProfile,
  seats: number
): Promise<{ booking: Booking; ledger: LedgerEntry; updatedSeats: number }> {
  const split = calculateCommissionSplit(ride.pricePerSeat, seats);
  const bookingId = generateSafeId('bk');
  const ledgerId = `ldg_${bookingId}`;
  const routeLabel = `${ride.originCity} → ${ride.destinationCity}`.slice(0, 160);

  try {
    const rideRef = doc(db, 'rides', ride.id);
    const bookingRef = doc(db, 'bookings', bookingId);
    const ledgerRef = doc(db, 'ledger', ledgerId);

    const updatedSeats = await runTransaction(db, async (tx) => {
      const rideSnap = await tx.get(rideRef);
      if (!rideSnap.exists()) {
        throw new Error('Ce trajet n’est plus disponible.');
      }
      const latest = rideSnap.data() as Omit<Ride, 'id'>;
      if (latest.seatsAvailable < seats) {
        throw new Error('Nombre de places insuffisant.');
      }
      const nextSeats = latest.seatsAvailable - seats;
      tx.update(rideRef, {
        seatsAvailable: nextSeats,
        status: nextSeats === 0 ? 'full' : 'active',
        updatedAt: serverTimestamp(),
      });
      tx.set(bookingRef, {
        rideId: ride.id,
        driverId: ride.driverId,
        driverName: ride.driverName.slice(0, 80),
        passengerId: passenger.uid,
        passengerName: passenger.displayName.slice(0, 80),
        routeLabel,
        departureDate: ride.departureDate,
        departureTime: ride.departureTime,
        seats: split.seats,
        pricePerSeat: split.pricePerSeat,
        totalAmount: split.totalAmount,
        commissionAmount: split.commissionAmount,
        driverNetAmount: split.driverNetAmount,
        paymentMode: 'demo',
        paymentStatus: 'demo_paid',
        status: 'confirmed',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      tx.set(ledgerRef, {
        bookingId,
        rideId: ride.id,
        driverId: ride.driverId,
        passengerId: passenger.uid,
        routeLabel,
        grossAmount: split.totalAmount,
        commissionAmount: split.commissionAmount,
        driverNetAmount: split.driverNetAmount,
        paymentMode: 'demo',
        status: 'recorded',
        createdAt: serverTimestamp(),
      });
      return nextSeats;
    });

    const booking: Booking = {
      id: bookingId,
      rideId: ride.id,
      driverId: ride.driverId,
      driverName: ride.driverName,
      passengerId: passenger.uid,
      passengerName: passenger.displayName,
      routeLabel,
      departureDate: ride.departureDate,
      departureTime: ride.departureTime,
      seats: split.seats,
      pricePerSeat: split.pricePerSeat,
      totalAmount: split.totalAmount,
      commissionAmount: split.commissionAmount,
      driverNetAmount: split.driverNetAmount,
      paymentMode: 'demo',
      paymentStatus: 'demo_paid',
      status: 'confirmed',
    };
    const ledger: LedgerEntry = {
      id: ledgerId,
      bookingId,
      rideId: ride.id,
      driverId: ride.driverId,
      passengerId: passenger.uid,
      routeLabel,
      grossAmount: split.totalAmount,
      commissionAmount: split.commissionAmount,
      driverNetAmount: split.driverNetAmount,
      paymentMode: 'demo',
      status: 'recorded',
    };
    return { booking, ledger, updatedSeats };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `bookings/${bookingId}`);
  }
}

export async function cancelBookingInFirestore(booking: Booking): Promise<void> {
  try {
    const rideRef = doc(db, 'rides', booking.rideId);
    const bookingRef = doc(db, 'bookings', booking.id);
    // Deterministic ledger doc ID prevents passengers from needing list/read access to commissions
    const ledgerRef = doc(db, 'ledger', `ldg_${booking.id}`);

    await runTransaction(db, async (tx) => {
      const rideSnap = await tx.get(rideRef);
      tx.update(bookingRef, {
        status: 'cancelled',
        paymentStatus: 'demo_refunded',
        updatedAt: serverTimestamp(),
      });
      if (rideSnap.exists()) {
        const latest = rideSnap.data() as Omit<Ride, 'id'>;
        const restored = Math.min(latest.seatsTotal, latest.seatsAvailable + booking.seats);
        tx.update(rideRef, {
          seatsAvailable: restored,
          status: 'active',
          updatedAt: serverTimestamp(),
        });
      }
      tx.update(ledgerRef, { status: 'reversed' });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.id}`);
  }
}

export async function fetchUserBookings(uid: string): Promise<{
  asPassenger: Booking[];
  asDriver: Booking[];
}> {
  try {
    const [pSnap, dSnap] = await Promise.all([
      getDocs(query(collection(db, 'bookings'), where('passengerId', '==', uid), limit(50))),
      getDocs(query(collection(db, 'bookings'), where('driverId', '==', uid), limit(50))),
    ]);
    return {
      asPassenger: pSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) })),
      asDriver: dSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) })),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bookings');
  }
}

export async function fetchLedgerForDriver(uid: string): Promise<LedgerEntry[]> {
  try {
    const q = query(collection(db, 'ledger'), where('driverId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LedgerEntry, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'ledger');
  }
}

export async function fetchDriverDocuments(driverId: string): Promise<DriverDocumentRecord[]> {
  try {
    const q = query(collection(db, 'driverDocuments', driverId, 'files'), limit(10));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as DriverDocumentRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `driverDocuments/${driverId}/files`);
  }
}

export async function uploadDriverDocument(
  driverId: string,
  docType: DriverDocType,
  file: { fileName: string; mimeType: 'image/jpeg' | 'image/png' | 'image/webp'; dataUrl: string; sizeBytes: number }
): Promise<DriverDocumentRecord> {
  if (!isSafeImageDataUrl(file.dataUrl)) {
    throw new Error('Image invalide ou trop volumineuse.');
  }
  const path = `driverDocuments/${driverId}/files/${docType}`;
  try {
    const payload: DriverDocumentRecord = {
      docType,
      driverId,
      fileName: file.fileName.slice(0, 120),
      mimeType: file.mimeType,
      dataUrl: file.dataUrl,
      sizeBytes: Math.min(350000, Math.max(10, Math.round(file.sizeBytes))),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'driverDocuments', driverId, 'files', docType), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchDriverPrivateInfo(driverId: string): Promise<UserPrivateInfo | null> {
  const path = `users/${driverId}/private/info`;
  try {
    const snap = await getDoc(doc(db, 'users', driverId, 'private', 'info'));
    return snap.exists() ? (snap.data() as UserPrivateInfo) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchMyVerificationRequest(driverId: string): Promise<VerificationRequest | null> {
  try {
    const q = query(
      collection(db, 'verificationRequests'),
      where('driverId', '==', driverId),
      limit(5)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VerificationRequest, 'id'>) }));
    // Pick most recent request by timestamp seconds if available
    list.sort((a, b) => {
      const ta = typeof a.updatedAt === 'object' && a.updatedAt && 'seconds' in a.updatedAt ? Number((a.updatedAt as { seconds: number }).seconds) : 0;
      const tb = typeof b.updatedAt === 'object' && b.updatedAt && 'seconds' in b.updatedAt ? Number((b.updatedAt as { seconds: number }).seconds) : 0;
      return tb - ta;
    });
    return list[0];
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'verificationRequests');
  }
}

export async function submitDriverVerification(
  profile: UserProfile,
  details: {
    existingRequestId?: string;
    displayName?: string;
    address?: string;
    phone: string;
    phoneVerified: boolean;
    cinNumber: string;
    licenseNumber: string;
    vehicleModel: string;
    vehicleYear: number;
    vehicleColor: string;
    vehiclePlate: string;
    city: string;
    uploadedDocs: DriverDocType[];
    legalAccepted: boolean;
    note: string;
  }
): Promise<VerificationRequest> {
  const isResubmit = Boolean(details.existingRequestId);
  const reqId = details.existingRequestId || generateSafeId('ver');
  const normalizedPhone = normalizeMoroccoPhone(details.phone) || details.phone.trim();
  const maskedPhone = maskMoroccoPhone(normalizedPhone);
  const maskedPlate = maskIdentifier(details.vehiclePlate);
  const cinLast4 = details.cinNumber.trim().slice(-4) || '0000';
  const licenseLast4 = details.licenseNumber.trim().slice(-4) || '0000';
  const cleanName = (details.displayName || profile.displayName).trim().slice(0, 80);
  const safeDocs = details.uploadedDocs.slice(0, 6);

  try {
    const batch = writeBatch(db);
    // Full PII stored ONLY in isolated private doc
    batch.set(
      doc(db, 'users', profile.uid, 'private', 'info'),
      {
        uid: profile.uid,
        email: (auth.currentUser?.email || 'conducteur@m3ana.ma').slice(0, 160),
        phone: normalizedPhone.slice(0, 30),
        phoneVerified: details.phoneVerified,
        ...(details.phoneVerified ? { phoneVerifiedAt: serverTimestamp() } : {}),
        address: (details.address || '').trim().slice(0, 160),
        cinNumber: details.cinNumber.trim().slice(0, 30),
        licenseNumber: details.licenseNumber.trim().slice(0, 40),
        vehiclePlate: details.vehiclePlate.trim().slice(0, 30),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    // Public profile gets non-PII vehicle info and pending flag (never driverVerified: true)
    batch.update(doc(db, 'users', profile.uid), {
      displayName: cleanName,
      role: 'driver',
      city: details.city.slice(0, 60),
      vehicleModel: details.vehicleModel.slice(0, 80),
      vehicleColor: details.vehicleColor.slice(0, 40),
      vehicleYear: details.vehicleYear,
      driverVerificationStatus: 'pending',
      updatedAt: serverTimestamp(),
    });

    const reqRef = doc(db, 'verificationRequests', reqId);
    if (isResubmit) {
      batch.update(reqRef, {
        driverName: cleanName,
        city: details.city.slice(0, 60),
        phoneMasked: maskedPhone,
        phoneVerified: details.phoneVerified,
        vehicleModel: details.vehicleModel.slice(0, 80),
        vehicleColor: details.vehicleColor.slice(0, 40),
        vehicleYear: details.vehicleYear,
        vehiclePlateMasked: maskedPlate,
        cinLast4,
        licenseLast4,
        uploadedDocs: safeDocs,
        legalAccepted: details.legalAccepted,
        note: details.note.slice(0, 300),
        status: 'pending',
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(reqRef, {
        driverId: profile.uid,
        driverName: cleanName,
        city: details.city.slice(0, 60),
        phoneMasked: maskedPhone,
        phoneVerified: details.phoneVerified,
        vehicleModel: details.vehicleModel.slice(0, 80),
        vehicleColor: details.vehicleColor.slice(0, 40),
        vehicleYear: details.vehicleYear,
        vehiclePlateMasked: maskedPlate,
        cinLast4,
        licenseLast4,
        uploadedDocs: safeDocs,
        requestedDocs: [],
        legalAccepted: details.legalAccepted,
        note: details.note.slice(0, 300),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return {
      id: reqId,
      driverId: profile.uid,
      driverName: cleanName,
      city: details.city,
      phoneMasked: maskedPhone,
      phoneVerified: details.phoneVerified,
      vehicleModel: details.vehicleModel,
      vehicleColor: details.vehicleColor,
      vehicleYear: details.vehicleYear,
      vehiclePlateMasked: maskedPlate,
      cinLast4,
      licenseLast4,
      uploadedDocs: safeDocs,
      requestedDocs: [],
      legalAccepted: details.legalAccepted,
      note: details.note,
      status: 'pending',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `verificationRequests/${reqId}`);
  }
}

export async function submitReport(
  reporter: UserProfile,
  targetType: 'ride' | 'user' | 'booking',
  targetId: string,
  reason: string,
  details: string
): Promise<Report> {
  const repId = generateSafeId('rep');
  try {
    await setDoc(doc(db, 'reports', repId), {
      reporterId: reporter.uid,
      reporterName: reporter.displayName.slice(0, 80),
      targetType,
      targetId,
      reason: reason.slice(0, 120),
      details: details.slice(0, 600),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: repId,
      reporterId: reporter.uid,
      reporterName: reporter.displayName,
      targetType,
      targetId,
      reason,
      details,
      status: 'open',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reports/${repId}`);
  }
}

export async function submitReview(
  booking: Booking,
  rating: number,
  comment: string
): Promise<Review> {
  const revId = generateSafeId('rev');
  try {
    await setDoc(doc(db, 'reviews', revId), {
      rideId: booking.rideId,
      bookingId: booking.id,
      driverId: booking.driverId,
      passengerId: booking.passengerId,
      passengerName: booking.passengerName.slice(0, 80),
      rating,
      comment: comment.slice(0, 400),
      createdAt: serverTimestamp(),
    });
    return {
      id: revId,
      rideId: booking.rideId,
      bookingId: booking.id,
      driverId: booking.driverId,
      passengerId: booking.passengerId,
      passengerName: booking.passengerName,
      rating,
      comment,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${revId}`);
  }
}

export async function sendBookingMessage(
  booking: Booking,
  sender: UserProfile,
  recipientId: string,
  text: string
): Promise<Message> {
  const msgId = generateSafeId('msg');
  try {
    await setDoc(doc(db, 'messages', msgId), {
      bookingId: booking.id,
      rideId: booking.rideId,
      senderId: sender.uid,
      senderName: sender.displayName.slice(0, 80),
      recipientId,
      text: text.trim().slice(0, 500),
      createdAt: serverTimestamp(),
    });
    return {
      id: msgId,
      bookingId: booking.id,
      rideId: booking.rideId,
      senderId: sender.uid,
      senderName: sender.displayName,
      recipientId,
      text: text.trim(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `messages/${msgId}`);
  }
}

export async function fetchMessagesForBooking(
  bookingId: string,
  uid: string
): Promise<Message[]> {
  try {
    const [sSnap, rSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'messages'),
          where('bookingId', '==', bookingId),
          where('senderId', '==', uid),
          limit(50)
        )
      ),
      getDocs(
        query(
          collection(db, 'messages'),
          where('bookingId', '==', bookingId),
          where('recipientId', '==', uid),
          limit(50)
        )
      ),
    ]);
    const combined = [
      ...sSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Message, 'id'>) })),
      ...rSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Message, 'id'>) })),
    ];
    return combined;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'messages');
  }
}

export async function fetchAdminSnapshot(): Promise<{
  users: UserProfile[];
  rides: Ride[];
  bookings: Booking[];
  ledger: LedgerEntry[];
  reports: Report[];
  verifications: VerificationRequest[];
}> {
  try {
    const [uSnap, rSnap, bSnap, lSnap, repSnap, vSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(100))),
      getDocs(query(collection(db, 'rides'), limit(100))),
      getDocs(query(collection(db, 'bookings'), limit(100))),
      getDocs(query(collection(db, 'ledger'), limit(100))),
      getDocs(query(collection(db, 'reports'), limit(100))),
      getDocs(query(collection(db, 'verificationRequests'), limit(100))),
    ]);
    return {
      users: uSnap.docs.map((d) => d.data() as UserProfile),
      rides: rSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Ride, 'id'>) })),
      bookings: bSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) })),
      ledger: lSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LedgerEntry, 'id'>) })),
      reports: repSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Report, 'id'>) })),
      verifications: vSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VerificationRequest, 'id'>) })),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_snapshot');
  }
}

export async function adminToggleUserSuspension(uid: string, suspended: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      suspended,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function adminDecideVerification(
  req: VerificationRequest,
  decision: 'approved' | 'needs_documents' | 'rejected',
  adminNote: string,
  requestedDocs: DriverDocType[] = []
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'verificationRequests', req.id), {
      status: decision,
      adminNote: adminNote.slice(0, 300),
      requestedDocs: decision === 'needs_documents' ? requestedDocs.slice(0, 6) : [],
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', req.driverId), {
      driverVerified: decision === 'approved',
      driverVerificationStatus: decision,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `verificationRequests/${req.id}`);
  }
}

export async function adminResolveReport(
  reportId: string,
  status: 'reviewing' | 'resolved' | 'dismissed',
  adminNote: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      adminNote: adminNote.slice(0, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${reportId}`);
  }
}

export async function adminDeleteRide(rideId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'rides', rideId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `rides/${rideId}`);
  }
}
