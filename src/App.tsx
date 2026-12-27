import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  ArrowLeftRight,
  Car,
  Compass,
  LogOut,
  Map as MapIcon,
  Search,
  Shield,
  Ticket,
  X,
} from 'lucide-react';
import {
  ActiveView,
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
  RideType,
  UserPrivateInfo,
  UserProfile,
  VerificationRequest,
} from './types/m3ana';
import { TRANSLATIONS } from './i18n/translations';
import { MOROCCO_CITIES, POPULAR_CORRIDORS, findCity, getCityLabel } from './data/moroccoCities';
import {
  DEFAULT_PRICING_CONFIG,
  MOROCCO_FARE_GRID,
  calculateAutoRidePrice,
  calculateMoroccoDistance,
  formatDuration,
} from './utils/commission';
import { canDriverPublishRides } from './utils/driverOnboarding';
import { ADMIN_OWNER_EMAIL, auth, googleProvider, testConnection } from './lib/firebase';
import {
  adminDecideVerification,
  adminDeleteRide,
  adminResolveReport,
  adminToggleUserSuspension,
  adminUpdatePricingConfig,
  cancelBookingInFirestore,
  createDemoBooking,
  ensureUserProfile,
  fetchAdminSnapshot,
  fetchDriverDocuments,
  fetchDriverPrivateInfo,
  fetchLedgerForDriver,
  fetchMessagesForBooking,
  fetchMyDriverRides,
  fetchMyVerificationRequest,
  fetchPricingConfig,
  fetchPublicReviews,
  fetchPublicRides,
  fetchUserBookings,
  publishRide,
  sendBookingMessage,
  submitDriverVerification,
  submitReport,
  submitReview,
} from './services/firestoreService';
import { M3anaLogo } from './components/M3anaLogo';
import { RideCard } from './components/RideCard';
import { RideDetailModal } from './components/RideDetailModal';
import { MoroccoMap } from './components/MoroccoMap';
import { PassengerView } from './components/PassengerView';
import { DriverView } from './components/DriverView';
import { AdminView } from './components/AdminView';
import { HeroBanner } from './components/HeroBanner';
import { TestimonialsSection } from './components/TestimonialsSection';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';

export default function App() {
  const [lang, setLang] = useState<AppLanguage>('fr');
  const [view, setView] = useState<ActiveView>('explore');
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isOwnerAdmin, setIsOwnerAdmin] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Public & user data
  const [pricingConfig, setPricingConfig] = useState<PricingConfig>(DEFAULT_PRICING_CONFIG);
  const [firestoreRides, setFirestoreRides] = useState<Ride[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [passengerBookings, setPassengerBookings] = useState<Booking[]>([]);
  const [driverBookings, setDriverBookings] = useState<Booking[]>([]);
  const [driverRides, setDriverRides] = useState<Ride[]>([]);
  const [driverLedger, setDriverLedger] = useState<LedgerEntry[]>([]);
  const [driverPrivateInfo, setDriverPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [driverDocuments, setDriverDocuments] = useState<DriverDocumentRecord[]>([]);
  const [myVerificationReq, setMyVerificationReq] = useState<VerificationRequest | null>(null);
  const [messagesByBooking, setMessagesByBooking] = useState<Record<string, Message[]>>({});

  // Admin data
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [adminRides, setAdminRides] = useState<Ride[]>([]);
  const [adminBookings, setAdminBookings] = useState<Booking[]>([]);
  const [adminLedger, setAdminLedger] = useState<LedgerEntry[]>([]);
  const [adminReports, setAdminReports] = useState<Report[]>([]);
  const [adminVerifications, setAdminVerifications] = useState<VerificationRequest[]>([]);

  // Search filters
  const [filterType, setFilterType] = useState<'all' | RideType>('all');
  const [fromCity, setFromCity] = useState('');
  const [toCity, setToCity] = useState('');
  const [searchDate, setSearchDate] = useState('');
  const [searchSeats, setSearchSeats] = useState(1);

  // Selected ride state
  const [selectedRide, setSelectedRide] = useState<Ride | null>(null);
  const [highlightedRideId, setHighlightedRideId] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const [imgFallback, setImgFallback] = useState<Record<string, boolean>>({});

  const t = TRANSLATIONS[lang];

  // Sync HTML dir & lang for full Arabic RTL support
  useEffect(() => {
    document.documentElement.dir = t.dir;
    document.documentElement.lang = lang === 'ar' ? 'ar' : 'fr';
  }, [lang, t.dir]);

  // Startup Firestore connectivity check, pricing config & public rides load
  useEffect(() => {
    void testConnection();
    fetchPricingConfig()
      .then((cfg) => setPricingConfig(cfg))
      .catch(() => {
        // Keep safe default pricing config offline
      });
    fetchPublicRides()
      .then((rides) => setFirestoreRides(rides))
      .catch(() => {
        // Keep empty list when offline/uninitialized
      });
    fetchPublicReviews()
      .then((list) => setReviews(list))
      .catch(() => {
        // Keep empty reviews list if offline
      });
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setCurrentUser(null);
        setIsOwnerAdmin(false);
        setPassengerBookings([]);
        setDriverBookings([]);
        setDriverRides([]);
        setDriverLedger([]);
        setDriverPrivateInfo(null);
        setDriverDocuments([]);
        setMyVerificationReq(null);
        setAuthReady(true);
        return;
      }

      const ownerCheck =
        fbUser.email?.toLowerCase() === ADMIN_OWNER_EMAIL &&
        fbUser.emailVerified === true;
      setIsOwnerAdmin(ownerCheck);

      try {
        const profile = await ensureUserProfile(fbUser, lang);
        setCurrentUser(profile);
        const [bk, drvRides, ldg, priv, docs, verReq] = await Promise.all([
          fetchUserBookings(fbUser.uid),
          fetchMyDriverRides(fbUser.uid),
          fetchLedgerForDriver(fbUser.uid),
          fetchDriverPrivateInfo(fbUser.uid),
          fetchDriverDocuments(fbUser.uid),
          fetchMyVerificationRequest(fbUser.uid),
        ]);
        setPassengerBookings(bk.asPassenger);
        setDriverBookings(bk.asDriver);
        setDriverRides(drvRides);
        setDriverLedger(ldg);
        setDriverPrivateInfo(priv);
        setDriverDocuments(docs);
        setMyVerificationReq(verReq);

        if (ownerCheck || profile.role === 'admin') {
          const snap = await fetchAdminSnapshot();
          setAdminUsers(snap.users);
          setAdminRides(snap.rides);
          setAdminBookings(snap.bookings);
          setAdminLedger(snap.ledger);
          setAdminReports(snap.reports);
          setAdminVerifications(snap.verifications);
        }
      } catch (err) {
        console.error('Failed loading user session data:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 4200);
  }, []);

  const allRides = useMemo(() => {
    return firestoreRides.filter((r) => r.status === 'active' && !r.id.startsWith('demo_'));
  }, [firestoreRides]);

  const passengerEstimate = useMemo(() => {
    if (!fromCity || !toCity) return null;
    const o = findCity(fromCity);
    const d = findCity(toCity);
    if (!o || !d) return null;
    const isSame = o.name.toLowerCase() === d.name.toLowerCase();
    const estType: RideType = isSame ? 'daily' : filterType === 'daily' ? 'daily' : 'intercity';
    const route = calculateMoroccoDistance(o.lat, o.lng, d.lat, d.lng, estType, o.name, d.name);
    const pricePerSeat = calculateAutoRidePrice(route.distanceKm, estType, pricingConfig);
    const appliedRate =
      estType === 'daily' || route.distanceKm <= 25
        ? pricingConfig.dailyRatePerKm
        : pricingConfig.intercityRatePerKm;
    return {
      from: o.name,
      to: d.name,
      type: estType,
      distanceKm: route.distanceKm,
      estimatedMinutes: route.estimatedMinutes,
      pricePerSeat,
      appliedRate,
    };
  }, [fromCity, toCity, filterType, pricingConfig]);

  const heroCasaRabatPrice = calculateAutoRidePrice(88, 'intercity', pricingConfig);

  const filteredRides = useMemo(() => {
    return allRides.filter((r) => {
      if (filterType !== 'all' && r.type !== filterType) return false;
      if (fromCity && r.originCity.toLowerCase() !== fromCity.toLowerCase()) return false;
      if (toCity && r.destinationCity.toLowerCase() !== toCity.toLowerCase()) return false;
      if (searchDate && r.departureDate !== searchDate) return false;
      if (r.seatsAvailable < searchSeats) return false;
      return true;
    });
  }, [allRides, filterType, fromCity, toCity, searchDate, searchSeats]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setShowAuthModal(false);
      flash('Connexion réussie.');
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Impossible de finaliser la connexion Google.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setView('explore');
    flash('Déconnexion effectuée.');
  };

  const handleConfirmBooking = async (ride: Ride, seats: number) => {
    if (!currentUser) return;
    const result = await createDemoBooking(ride, currentUser, seats);
    setPassengerBookings((prev) => [result.booking, ...prev]);
    setFirestoreRides((prev) =>
      prev.map((r) =>
        r.id === ride.id
          ? { ...r, seatsAvailable: result.updatedSeats, status: result.updatedSeats === 0 ? 'full' : 'active' }
          : r
      )
    );
    flash('Réservation confirmée en mode démonstration.');
  };

  const handleCancelBooking = async (booking: Booking) => {
    await cancelBookingInFirestore(booking);
    setPassengerBookings((prev) =>
      prev.map((b) =>
        b.id === booking.id ? { ...b, status: 'cancelled', paymentStatus: 'demo_refunded' } : b
      )
    );
    const updated = await fetchPublicRides();
    setFirestoreRides(updated);
  };

  const handlePublishRide = async (
    data: Omit<Ride, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'commissionRate' | 'seatsAvailable' | 'pricePerSeat'>
  ) => {
    if (!canDriverPublishRides(currentUser, isOwnerAdmin)) {
      throw new Error('Votre compte conducteur doit être validé par l’administrateur avant de publier un trajet.');
    }
    const created = await publishRide(data, pricingConfig);
    setFirestoreRides((prev) => [created, ...prev]);
    setDriverRides((prev) => [created, ...prev]);
    flash('Trajet publié avec prix calculé automatiquement.');
  };

  const handleSubmitVerification = async (details: {
    existingRequestId?: string;
    displayName: string;
    address: string;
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
  }) => {
    if (!currentUser) return;
    const req = await submitDriverVerification(currentUser, details);
    setMyVerificationReq(req);
    setDriverPrivateInfo((prev) => ({
      uid: currentUser.uid,
      email: prev?.email || auth.currentUser?.email || '',
      phone: details.phone,
      phoneVerified: details.phoneVerified,
      address: details.address,
      cinNumber: details.cinNumber,
      licenseNumber: details.licenseNumber,
      vehiclePlate: details.vehiclePlate,
    }));
    setCurrentUser((prev) =>
      prev
        ? {
            ...prev,
            displayName: details.displayName,
            role: 'driver',
            city: details.city,
            vehicleModel: details.vehicleModel,
            vehicleColor: details.vehicleColor,
            vehicleYear: details.vehicleYear,
            driverVerificationStatus: 'pending',
          }
        : prev
    );
    if (isOwnerAdmin) {
      setAdminVerifications((prev) => {
        const filtered = prev.filter((item) => item.id !== req.id);
        return [req, ...filtered];
      });
    }
  };

  const handleRefreshDriverStatus = async () => {
    const fbUser = auth.currentUser;
    if (!fbUser) return;
    const [profile, verReq, docs] = await Promise.all([
      ensureUserProfile(fbUser, lang),
      fetchMyVerificationRequest(fbUser.uid),
      fetchDriverDocuments(fbUser.uid),
    ]);
    setCurrentUser(profile);
    setMyVerificationReq(verReq);
    setDriverDocuments(docs);
    flash('Statut du dossier actualisé.');
  };

  const handleSubmitReport = async (
    targetType: 'ride' | 'user',
    targetId: string,
    reason: string,
    details: string
  ) => {
    if (!currentUser) return;
    const rep = await submitReport(currentUser, targetType, targetId, reason, details);
    if (isOwnerAdmin) setAdminReports((prev) => [rep, ...prev]);
    flash('Signalement enregistré.');
  };

  const handleLoadMessages = async (bookingId: string) => {
    if (!currentUser) return;
    const list = await fetchMessagesForBooking(bookingId, currentUser.uid);
    setMessagesByBooking((prev) => ({ ...prev, [bookingId]: list }));
  };

  const handleSendMessage = async (booking: Booking, recipientId: string, text: string) => {
    if (!currentUser) return;
    const msg = await sendBookingMessage(booking, currentUser, recipientId, text);
    setMessagesByBooking((prev) => ({
      ...prev,
      [booking.id]: [...(prev[booking.id] || []), msg],
    }));
  };

  const handleSubmitReview = async (booking: Booking, rating: number, comment: string) => {
    const rev = await submitReview(booking, rating, comment);
    setReviews((prev) => [rev, ...prev]);
  };

  const handleAdminRefresh = async () => {
    const snap = await fetchAdminSnapshot();
    setAdminUsers(snap.users);
    setAdminRides(snap.rides);
    setAdminBookings(snap.bookings);
    setAdminLedger(snap.ledger);
    setAdminReports(snap.reports);
    setAdminVerifications(snap.verifications);
    setFirestoreRides(snap.rides.filter((r) => r.status === 'active' && !r.id.startsWith('demo_')));
  };

  const isApprovedDriver = canDriverPublishRides(currentUser, isOwnerAdmin);

  const navItems: { id: ActiveView; label: string; icon: React.ReactNode }[] = [
    { id: 'explore', label: t.navExplore, icon: <Compass className="w-5 h-5" aria-hidden="true" /> },
    { id: 'map', label: t.navMap, icon: <MapIcon className="w-5 h-5" aria-hidden="true" /> },
    { id: 'passenger', label: t.navPassenger, icon: <Ticket className="w-5 h-5" aria-hidden="true" /> },
    {
      id: 'driver',
      label: isApprovedDriver ? t.navDriver : t.becomeDriver,
      icon: <Car className="w-5 h-5" aria-hidden="true" />,
    },
  ];
  if (isOwnerAdmin || currentUser?.role === 'admin') {
    navItems.push({
      id: 'admin',
      label: t.navAdmin,
      icon: <Shield className="w-5 h-5" aria-hidden="true" />,
    });
  }

  const swapCities = () => {
    const prevFrom = fromCity;
    setFromCity(toCity);
    setToCity(prevFrom);
  };

  const clearFilters = () => {
    setFilterType('all');
    setFromCity('');
    setToCity('');
    setSearchDate('');
    setSearchSeats(1);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f9fa] text-neutral-900 pb-20 md:pb-0">
      {/* TOP BAR CONTRACT: Strictly 3 zones (Brand | 4-5 links | 1 Primary action) */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/95 backdrop-blur-md border-b border-neutral-200">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setView('explore')}
            className="flex items-center whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#b91c1c] rounded-lg"
            aria-label="M3ana Accueil"
          >
            <M3anaLogo variant="compact" theme="light" />
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-neutral-600" aria-label="Navigation principale">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                  view === item.id
                    ? 'text-neutral-900 font-semibold border-[#b91c1c]'
                    : 'border-transparent hover:text-neutral-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center shrink-0">
            {currentUser ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-neutral-800 bg-neutral-100 rounded-xl hover:bg-neutral-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title={currentUser.displayName}
              >
                <span className="max-w-[110px] truncate">{currentUser.displayName.split(' ')[0]}</span>
                <LogOut className="w-3.5 h-3.5 text-neutral-500" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#b91c1c] rounded-xl hover:bg-[#991b1b] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.signIn}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Subtle Secondary Utility Bar (Language Switcher FR / AR / Darija + PWA Install) */}
      <div className="bg-white border-b border-neutral-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-0.5 bg-neutral-100 rounded-lg" role="group" aria-label="Langue">
            {(
              [
                ['fr', 'FR'],
                ['ar', 'العربية'],
                ['darija', 'Darija'],
              ] as const
            ).map(([code, lbl]) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === code ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs text-neutral-500">{t.demoModeBadge}</span>
            <PWAInstallButton label={t.installApp} />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        {toast && (
          <div role="status" className="p-3.5 rounded-xl bg-neutral-900 text-white text-sm font-medium flex items-center justify-between">
            <span>{toast}</span>
            <button type="button" onClick={() => setToast('')} aria-label="Fermer" className="text-neutral-400 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* VIEW: EXPLORE */}
        {view === 'explore' && (
          <div className="space-y-8">
            {/* Full-Width Cinematic Hero Banner with Arabic Messages */}
            <HeroBanner
              lang={lang}
              t={t}
              pricingConfig={pricingConfig}
              casaRabatPrice={heroCasaRabatPrice}
              isApprovedDriver={isApprovedDriver}
              onDriverClick={() => setView('driver')}
              onMapClick={() => setView('map')}
            />

            {/* Full-Width Search Panel */}
            <section className="bg-white border border-neutral-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-xl">
                  {(
                    [
                      ['all', t.typeAll],
                      ['intercity', t.typeIntercity],
                      ['daily', t.typeDaily],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setFilterType(val)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        filterType === val
                          ? val === 'daily'
                            ? 'bg-white text-[#047857] shadow-sm'
                            : 'bg-white text-neutral-900 shadow-sm'
                          : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                {(fromCity || toCity || searchDate || filterType !== 'all' || searchSeats > 1) && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-xs font-semibold text-[#b91c1c] hover:underline cursor-pointer"
                  >
                    {t.clearFilter}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <div className="md:col-span-3">
                  <label htmlFor="search-from" className="block text-xs font-semibold text-neutral-600 mb-1">
                    {t.fromLabel}
                  </label>
                  <select
                    id="search-from"
                    value={fromCity}
                    onChange={(e) => setFromCity(e.target.value)}
                    className="w-full h-11 px-3 text-sm bg-neutral-50 border border-neutral-200 rounded-xl"
                  >
                    <option value="">{t.cityPlaceholder}</option>
                    {MOROCCO_CITIES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {lang === 'ar' ? c.nameAr : c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="hidden md:flex md:col-span-1 justify-center">
                  <button
                    type="button"
                    onClick={swapCities}
                    aria-label="Inverser départ et arrivée"
                    className="h-11 w-11 flex items-center justify-center rounded-xl border border-neutral-200 text-neutral-600 hover:bg-neutral-50 cursor-pointer"
                  >
                    <ArrowLeftRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="md:col-span-3">
                  <label htmlFor="search-to" className="block text-xs font-semibold text-neutral-600 mb-1">
                    {t.toLabel}
                  </label>
                  <select
                    id="search-to"
                    value={toCity}
                    onChange={(e) => setToCity(e.target.value)}
                    className="w-full h-11 px-3 text-sm bg-neutral-50 border border-neutral-200 rounded-xl"
                  >
                    <option value="">{t.cityPlaceholder}</option>
                    {MOROCCO_CITIES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {lang === 'ar' ? c.nameAr : c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label htmlFor="search-date" className="block text-xs font-semibold text-neutral-600 mb-1">
                    {t.dateLabel}
                  </label>
                  <input
                    id="search-date"
                    type="date"
                    value={searchDate}
                    onChange={(e) => setSearchDate(e.target.value)}
                    className="w-full h-11 px-3 text-sm bg-neutral-50 border border-neutral-200 rounded-xl"
                  />
                </div>

                <div className="md:col-span-1">
                  <label htmlFor="search-seats" className="block text-xs font-semibold text-neutral-600 mb-1">
                    {t.seatsLabel}
                  </label>
                  <select
                    id="search-seats"
                    value={searchSeats}
                    onChange={(e) => setSearchSeats(Number(e.target.value))}
                    className="w-full h-11 px-2 text-sm bg-neutral-50 border border-neutral-200 rounded-xl tabular-nums"
                  >
                    {[1, 2, 3, 4].map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById('rides-list-section');
                      el?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="w-full h-11 px-4 rounded-xl bg-[#b91c1c] text-white text-sm font-semibold hover:bg-[#991b1b] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Search className="w-4 h-4" aria-hidden="true" />
                    <span>{t.searchBtn}</span>
                  </button>
                </div>
              </div>

              {/* Automatic Live Route Price Estimator for Passengers (No commission shown) */}
              {passengerEstimate && (
                <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-neutral-500">
                      {t.autoPriceEstimateLabel}
                    </div>
                    <div className="text-sm sm:text-base font-bold text-neutral-900 font-display">
                      {getCityLabel(passengerEstimate.from, lang)} → {getCityLabel(passengerEstimate.to, lang)}
                    </div>
                    <div className="text-xs text-neutral-600 tabular-nums flex flex-wrap items-center gap-2">
                      <span dir="ltr">{passengerEstimate.distanceKm} km</span>
                      <span aria-hidden="true">·</span>
                      <span dir="ltr">{formatDuration(passengerEstimate.estimatedMinutes)}</span>
                      <span aria-hidden="true">·</span>
                      <span dir="ltr">{passengerEstimate.appliedRate.toFixed(2)} DH/km</span>
                    </div>
                  </div>
                  <div className="text-end tabular-nums">
                    <div className="text-2xl font-bold text-[#047857] font-display" dir="ltr">
                      {passengerEstimate.pricePerSeat} DH
                    </div>
                    <div className="text-xs text-neutral-500">{t.perSeat}</div>
                  </div>
                </div>
              )}

              {/* Popular Corridors */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 border-t border-neutral-100 text-xs">
                <span className="font-semibold text-neutral-500">{t.popularRoutes} :</span>
                {POPULAR_CORRIDORS.map((cor) => (
                  <button
                    key={cor.labelFr}
                    type="button"
                    onClick={() => {
                      setFilterType('intercity');
                      setFromCity(cor.from);
                      setToCity(cor.to);
                    }}
                    className="text-neutral-700 hover:text-[#b91c1c] font-medium hover:underline cursor-pointer"
                  >
                    {lang === 'ar' ? cor.labelAr : cor.labelFr}
                  </button>
                ))}
              </div>
            </section>

            {/* Rides List + Interactive Morocco Map Side Column */}
            <section id="rides-list-section" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-xl font-bold text-neutral-900 font-display">
                    {t.availableRides}{' '}
                    <span className="text-sm font-medium text-neutral-500 tabular-nums">
                      ({filteredRides.length})
                    </span>
                  </h2>
                  <span className="text-xs text-neutral-500">{t.allMorocco}</span>
                </div>

                {filteredRides.length === 0 ? (
                  <div className="bg-white border border-neutral-200 rounded-2xl p-8 sm:p-10 text-center flex flex-col items-center justify-center gap-4 lg:min-h-[380px]">
                    <div className="w-12 h-12 rounded-2xl bg-neutral-100 text-neutral-600 flex items-center justify-center mx-auto">
                      <Car className="w-6 h-6" aria-hidden="true" />
                    </div>
                    {allRides.length === 0 ? (
                      <>
                        <div className="space-y-1.5">
                          <h3 className="text-base font-bold text-neutral-900">
                            {t.emptyPlatformTitle}
                          </h3>
                          <p className="text-sm text-neutral-600 max-w-md mx-auto leading-relaxed">
                            {t.emptyPlatformDesc}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setView('driver')}
                          className="px-5 py-2.5 rounded-xl bg-[#b91c1c] text-white text-xs font-semibold hover:bg-[#991b1b] transition-colors cursor-pointer"
                        >
                          {isApprovedDriver ? t.publishRideTitle : t.becomeDriver}
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="space-y-1.5">
                          <h3 className="text-base font-bold text-neutral-900">{t.noRidesTitle}</h3>
                          <p className="text-sm text-neutral-500">{t.noRidesDesc}</p>
                        </div>
                        <button
                          type="button"
                          onClick={clearFilters}
                          className="px-4 py-2 rounded-xl bg-neutral-900 text-white text-xs font-semibold cursor-pointer"
                        >
                          {t.clearFilter}
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredRides.map((ride) => (
                      <div
                        key={ride.id}
                        onMouseEnter={() => setHighlightedRideId(ride.id)}
                        onMouseLeave={() => setHighlightedRideId(null)}
                      >
                        <RideCard
                          ride={ride}
                          lang={lang}
                          t={t}
                          isSelected={highlightedRideId === ride.id}
                          onSelect={(r) => setSelectedRide(r)}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
                <MoroccoMap
                  rides={filteredRides}
                  selectedRideId={highlightedRideId}
                  onSelectRide={(r) => setSelectedRide(r)}
                  heightClass="h-[380px]"
                />
                <div className="bg-white border border-neutral-200 rounded-2xl p-5 space-y-2">
                  <h3 className="text-sm font-bold text-neutral-900">{t.autoPriceTitle}</h3>
                  <p className="text-xs text-neutral-600 leading-relaxed">{t.autoPriceDesc}</p>
                  <div className="pt-2 grid grid-cols-3 gap-2 text-center tabular-nums">
                    <div className="p-2.5 rounded-xl bg-neutral-50">
                      <div className="text-[11px] text-neutral-500">Interurbain</div>
                      <div className="text-sm font-bold text-neutral-900" dir="ltr">
                        {pricingConfig.intercityRatePerKm.toFixed(2)} DH/km
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-neutral-50">
                      <div className="text-[11px] text-neutral-500">Quotidien</div>
                      <div className="text-sm font-bold text-neutral-900" dir="ltr">
                        {pricingConfig.dailyRatePerKm.toFixed(2)} DH/km
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-emerald-50/70">
                      <div className="text-[11px] text-[#047857]">Max places</div>
                      <div className="text-sm font-bold text-[#047857]">
                        {pricingConfig.maxSeatsPerRide}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Moroccan Automatic Per-Km Fare Guide Table (Passenger-safe: NO commissions shown) */}
            <section className="bg-white border border-neutral-200 rounded-2xl overflow-hidden">
              <div className="px-5 sm:px-6 py-5 border-b border-neutral-100 flex flex-wrap items-end justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="text-lg sm:text-xl font-bold text-neutral-900 font-display">
                    {t.fareGuideTitle}
                  </h2>
                  <p className="text-xs text-neutral-600 max-w-2xl leading-relaxed">
                    {t.fareGuideSubtitle}
                  </p>
                </div>
                <span className="text-xs text-neutral-500">{t.fareGuideNote}</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs sm:text-sm">
                  <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200 text-xs">
                    <tr>
                      <th className="px-5 py-3 font-semibold text-start">{t.fareColRoute}</th>
                      <th className="px-4 py-3 font-semibold text-start">{t.fareColDistance}</th>
                      <th className="px-4 py-3 font-semibold text-start">{t.fareColToll}</th>
                      <th className="px-4 py-3 font-semibold text-start">{t.fareColRange}</th>
                      <th className="px-5 py-3 font-semibold text-end">{t.fareColRecommended}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 tabular-nums">
                    {MOROCCO_FARE_GRID.map((row) => {
                      const autoPrice = calculateAutoRidePrice(row.distanceKm, row.type, pricingConfig);
                      const rateUsed =
                        row.type === 'daily' || row.distanceKm <= 25
                          ? pricingConfig.dailyRatePerKm
                          : pricingConfig.intercityRatePerKm;
                      const avgSpeed = row.type === 'daily' || row.distanceKm <= 35 ? 36 : 92;
                      const estMin = Math.max(10, Math.round((row.distanceKm / avgSpeed) * 60));
                      return (
                        <tr
                          key={row.id}
                          onClick={() => {
                            setFilterType(row.type);
                            if (row.type === 'daily') {
                              setFromCity('');
                              setToCity('');
                            } else {
                              setFromCity(row.from);
                              setToCity(row.to);
                            }
                            document.getElementById('rides-list-section')?.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="hover:bg-neutral-50 transition-colors cursor-pointer"
                        >
                          <td className="px-5 py-3 font-semibold text-neutral-900 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setFilterType(row.type);
                                if (row.type === 'daily') {
                                  setFromCity('');
                                  setToCity('');
                                } else {
                                  setFromCity(row.from);
                                  setToCity(row.to);
                                }
                                document.getElementById('rides-list-section')?.scrollIntoView({ behavior: 'smooth' });
                              }}
                              className="text-start font-semibold text-neutral-900 hover:text-[#b91c1c] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#b91c1c] rounded"
                            >
                              {lang === 'ar' ? row.labelAr : row.labelFr}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-neutral-600 whitespace-nowrap">
                            <span dir="ltr" className="inline-block">
                              {row.distanceKm} km
                            </span>
                          </td>
                          <td className="px-4 py-3 text-neutral-500 whitespace-nowrap">
                            <span dir="ltr" className="inline-block">
                              {rateUsed.toFixed(2)} DH/km
                            </span>
                          </td>
                          <td className="px-4 py-3 text-neutral-600 whitespace-nowrap">
                            <span dir="ltr" className="inline-block">
                              {formatDuration(estMin)}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-end font-bold text-[#047857] whitespace-nowrap">
                            <span dir="ltr" className="inline-block">
                              {autoPrice} DH
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Illustrative Community Testimonials (separated from live rides & drivers) */}
            <TestimonialsSection lang={lang} t={t} />

            {/* Editorial Visual Pair: Intercity & Daily Commute */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setFilterType('intercity');
                  setFromCity('Tanger');
                  setToCity('');
                  window.scrollTo({ top: 360, behavior: 'smooth' });
                }}
                className="group relative h-64 rounded-2xl overflow-hidden border border-neutral-200 text-start cursor-pointer"
              >
                {!imgFallback.tangier ? (
                  <img
                    src="/src/assets/images/morocco_tangier_coast_1798360862511.jpg"
                    alt="Trajets entre villes sur la corniche de Tanger"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFallback((f) => ({ ...f, tangier: true }))}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#0f172a] to-[#b91c1c]" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                <div className="absolute bottom-5 start-5 end-5 text-white">
                  <div className="text-xs font-medium text-neutral-200">01. {t.typeIntercity}</div>
                  <div className="text-xl font-bold font-display mt-1">
                    {getCityLabel('Tanger', lang)} · {getCityLabel('Fès', lang)} · {getCityLabel('Casablanca', lang)} · {getCityLabel('Oujda', lang)}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setFilterType('daily');
                  setFromCity('');
                  setToCity('');
                  window.scrollTo({ top: 360, behavior: 'smooth' });
                }}
                className="group relative h-64 rounded-2xl overflow-hidden border border-neutral-200 text-start cursor-pointer"
              >
                {!imgFallback.marrakech ? (
                  <img
                    src="/src/assets/images/morocco_city_commute_1798360861503.jpg"
                    alt="Trajets quotidiens à Marrakech"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFallback((f) => ({ ...f, marrakech: true }))}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#064e3b] to-[#047857]" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                <div className="absolute bottom-5 start-5 end-5 text-white">
                  <div className="text-xs font-medium text-neutral-200">02. {t.typeDaily}</div>
                  <div className="text-xl font-bold font-display mt-1">
                    Domicile–Travail & Domicile–Université
                  </div>
                </div>
              </button>
            </section>
          </div>
        )}

        {/* VIEW: FULL MAP */}
        {view === 'map' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-neutral-900 font-display">{t.navMap}</h2>
                <p className="text-sm text-neutral-500">
                  Localisez les départs, destinations et distances sur tout le Maroc ({filteredRides.length} trajets actifs).
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-neutral-200/70 rounded-xl">
                {(['all', 'intercity', 'daily'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setFilterType(k)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      filterType === k ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-600'
                    }`}
                  >
                    {k === 'all' ? t.typeAll : k === 'intercity' ? t.typeIntercity : t.typeDaily}
                  </button>
                ))}
              </div>
            </div>
            <MoroccoMap
              rides={filteredRides}
              selectedRideId={highlightedRideId}
              onSelectRide={(r) => setSelectedRide(r)}
              heightClass="h-[520px]"
            />
            {filteredRides.length === 0 ? (
              <div className="bg-white border border-neutral-200 rounded-2xl p-8 text-center space-y-3">
                <h3 className="text-base font-bold text-neutral-900">
                  {allRides.length === 0 ? t.emptyPlatformTitle : t.noRidesTitle}
                </h3>
                <p className="text-sm text-neutral-500 max-w-md mx-auto">
                  {allRides.length === 0 ? t.emptyPlatformDesc : t.noRidesDesc}
                </p>
                {allRides.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setView('driver')}
                    className="px-4 py-2 rounded-xl bg-[#b91c1c] text-white text-xs font-semibold hover:bg-[#991b1b] cursor-pointer"
                  >
                    {isApprovedDriver ? t.publishRideTitle : t.becomeDriver}
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredRides.slice(0, 6).map((r) => (
                  <RideCard key={r.id} ride={r} lang={lang} t={t} onSelect={(sel) => setSelectedRide(sel)} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* VIEW: PASSENGER */}
        {view === 'passenger' && (
          <PassengerView
            currentUser={currentUser}
            bookings={passengerBookings}
            messagesByBooking={messagesByBooking}
            t={t}
            onRequireAuth={() => setShowAuthModal(true)}
            onCancelBooking={handleCancelBooking}
            onSendMessage={handleSendMessage}
            onLoadMessages={handleLoadMessages}
            onSubmitReview={handleSubmitReview}
          />
        )}

        {/* VIEW: DRIVER / BECOME DRIVER */}
        {view === 'driver' && (
          <DriverView
            currentUser={currentUser}
            isAdmin={isOwnerAdmin || currentUser?.role === 'admin'}
            privateInfo={driverPrivateInfo}
            existingRequest={myVerificationReq}
            driverDocuments={driverDocuments}
            pricingConfig={pricingConfig}
            driverRides={driverRides}
            driverBookings={driverBookings}
            ledgerEntries={driverLedger}
            lang={lang}
            t={t}
            onRequireAuth={() => setShowAuthModal(true)}
            onDocumentUploaded={(docItem) => {
              setDriverDocuments((prev) => [
                ...prev.filter((d) => d.docType !== docItem.docType),
                docItem,
              ]);
            }}
            onPublishRide={handlePublishRide}
            onSubmitVerification={handleSubmitVerification}
            onRefreshStatus={handleRefreshDriverStatus}
          />
        )}

        {/* VIEW: ADMIN */}
        {view === 'admin' && (
          <AdminView
            isAdmin={isOwnerAdmin || currentUser?.role === 'admin'}
            pricingConfig={pricingConfig}
            users={adminUsers}
            rides={adminRides}
            bookings={adminBookings}
            ledger={adminLedger}
            reports={adminReports}
            verifications={adminVerifications}
            t={t}
            onSavePricingConfig={async (nextCfg) => {
              if (!currentUser) return;
              const saved = await adminUpdatePricingConfig(currentUser.uid, nextCfg);
              setPricingConfig(saved);
              flash(t.adminPricingSaved);
            }}
            onToggleSuspend={async (uid, suspended) => {
              await adminToggleUserSuspension(uid, suspended);
              await handleAdminRefresh();
            }}
            onDecideVerification={async (req, decision, note, requestedDocs) => {
              await adminDecideVerification(req, decision, note, requestedDocs);
              await handleAdminRefresh();
              if (currentUser && req.driverId === currentUser.uid) {
                await handleRefreshDriverStatus();
              }
            }}
            onResolveReport={async (repId, status, note) => {
              await adminResolveReport(repId, status, note);
              await handleAdminRefresh();
            }}
            onDeleteRide={async (rideId) => {
              await adminDeleteRide(rideId);
              await handleAdminRefresh();
            }}
          />
        )}
      </main>

      {/* Quiet Legal & Regulatory Footer */}
      <footer className="mt-12 bg-[#111618] text-neutral-300 border-t border-neutral-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-5 space-y-3">
            <M3anaLogo variant="lockup" theme="dark" />
          </div>
          <div className="md:col-span-7 space-y-3 text-xs leading-relaxed">
            <p className="text-neutral-200">{t.legalBanner}</p>
            <p className="text-neutral-400">{t.demoPaymentNotice}</p>
            <div className="pt-2 flex flex-wrap items-center gap-4 text-neutral-400">
              <span>© {new Date().getFullYear()} M3ana – معانا</span>
              <span aria-hidden="true">·</span>
              <span>Maroc · FR / AR / Darija</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Thumb-Zone Navigation */}
      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-neutral-200 flex items-center justify-around px-2"
      >
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setView(item.id)}
            className={`min-w-[48px] min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer ${
              view === item.id ? 'text-[#b91c1c]' : 'text-neutral-500'
            }`}
          >
            {item.icon}
            <span className="truncate max-w-[64px]">{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Ride Detail & Demo Booking Modal */}
      {selectedRide && (
        <RideDetailModal
          ride={selectedRide}
          reviews={reviews}
          currentUser={currentUser}
          lang={lang}
          t={t}
          onClose={() => setSelectedRide(null)}
          onConfirmBooking={handleConfirmBooking}
          onRequireAuth={() => {
            setSelectedRide(null);
            setShowAuthModal(true);
          }}
          onSubmitReport={handleSubmitReport}
        />
      )}

      {/* Auth Modal (Firebase Google Sign-In) */}
      {showAuthModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white border border-neutral-200 rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <M3anaLogo variant="compact" theme="light" />
              <button
                type="button"
                onClick={() => setShowAuthModal(false)}
                aria-label="Fermer"
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-neutral-900 font-display">{t.signIn}</h2>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Connectez-vous avec votre compte Google pour publier des trajets, réserver des places, envoyer des messages et accéder à vos espaces protégés.
              </p>
            </div>
            {authError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                {authError}
              </p>
            )}
            <button
              type="button"
              disabled={authBusy || !authReady}
              onClick={handleGoogleSignIn}
              className="w-full h-12 rounded-xl bg-[#b91c1c] text-white text-sm font-semibold hover:bg-[#991b1b] disabled:bg-neutral-300 transition-colors cursor-pointer"
            >
              {authBusy ? 'Connexion en cours...' : 'Continuer avec Google'}
            </button>
            <p className="text-[11px] text-neutral-500 leading-relaxed">
              Vos données personnelles (e-mail, téléphone, CIN, permis) sont strictement isolées grâce aux règles de sécurité Cloud Firestore.
            </p>
          </div>
        </div>
      )}

      <OfflineIndicator message={t.offlineMessage} />
    </div>
  );
}
