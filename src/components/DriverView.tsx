import React, { useMemo, useState } from 'react';
import { CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import {
  AppLanguage,
  Booking,
  DriverDocType,
  DriverDocumentRecord,
  LedgerEntry,
  PricingConfig,
  Ride,
  RideType,
  UserPrivateInfo,
  UserProfile,
  VerificationRequest,
} from '../types/m3ana';
import { Translations } from '../i18n/translations';
import { MOROCCO_CITIES, findCity } from '../data/moroccoCities';
import {
  MAX_CARPOOL_SEATS,
  calculateAutoRidePrice,
  calculateCommissionSplit,
  calculateMoroccoDistance,
  formatDuration,
  validateRideInput,
} from '../utils/commission';
import { DRIVER_DOC_LABELS, canDriverPublishRides } from '../utils/driverOnboarding';
import { BecomeDriverView } from './BecomeDriverView';

interface Props {
  currentUser: UserProfile | null;
  isAdmin?: boolean;
  privateInfo: UserPrivateInfo | null;
  existingRequest: VerificationRequest | null;
  driverDocuments: DriverDocumentRecord[];
  pricingConfig: PricingConfig;
  driverRides: Ride[];
  driverBookings: Booking[];
  ledgerEntries: LedgerEntry[];
  lang: AppLanguage;
  t: Translations;
  onRequireAuth: () => void;
  onDocumentUploaded: (doc: DriverDocumentRecord) => void;
  onPublishRide: (
    data: Omit<Ride, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'commissionRate' | 'seatsAvailable' | 'pricePerSeat'>
  ) => Promise<void>;
  onSubmitVerification: (details: {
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
  }) => Promise<void>;
  onRefreshStatus?: () => Promise<void>;
}

const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

export const DriverView: React.FC<Props> = ({
  currentUser,
  isAdmin = false,
  privateInfo,
  existingRequest,
  driverDocuments,
  pricingConfig,
  driverRides,
  driverBookings,
  ledgerEntries,
  lang,
  t,
  onRequireAuth,
  onDocumentUploaded,
  onPublishRide,
  onSubmitVerification,
  onRefreshStatus,
}) => {
  const [tab, setTab] = useState<'publish' | 'rides' | 'wallet' | 'verify'>('publish');

  const defaultDate = new Date().toISOString().slice(0, 10);
  const [type, setType] = useState<RideType>('intercity');
  const [originCity, setOriginCity] = useState('Casablanca');
  const [originDistrict, setOriginDistrict] = useState('Casa-Voyageurs');
  const [destinationCity, setDestinationCity] = useState('Rabat');
  const [destinationDistrict, setDestinationDistrict] = useState('Agdal');
  const [departureDate, setDepartureDate] = useState(defaultDate);
  const [departureTime, setDepartureTime] = useState('08:30');
  const [seatsTotal, setSeatsTotal] = useState(Math.min(3, pricingConfig.maxSeatsPerRide || MAX_CARPOOL_SEATS));
  const [vehicleModel, setVehicleModel] = useState(currentUser?.vehicleModel || 'Dacia Sandero');
  const [vehicleColor, setVehicleColor] = useState(currentUser?.vehicleColor || 'Gris');
  const [notes, setNotes] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringDays, setRecurringDays] = useState<string[]>(['Lun', 'Mar', 'Mer', 'Jeu', 'Ven']);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const originObj = findCity(originCity) || MOROCCO_CITIES[0];
  const destObj = findCity(destinationCity) || MOROCCO_CITIES[1];

  const maxSeats = Math.max(1, Math.min(MAX_CARPOOL_SEATS, pricingConfig.maxSeatsPerRide || MAX_CARPOOL_SEATS));

  const routeCalc = useMemo(
    () =>
      calculateMoroccoDistance(
        originObj.lat,
        originObj.lng,
        destObj.lat,
        destObj.lng,
        type,
        originCity,
        destinationCity
      ),
    [originObj, destObj, type, originCity, destinationCity]
  );

  const autoPricePerSeat = useMemo(
    () => calculateAutoRidePrice(routeCalc.distanceKm, type, pricingConfig),
    [routeCalc.distanceKm, type, pricingConfig]
  );

  const appliedRatePerKm =
    type === 'daily' || routeCalc.distanceKm <= 25
      ? pricingConfig.dailyRatePerKm
      : pricingConfig.intercityRatePerKm;

  const split = calculateCommissionSplit(autoPricePerSeat, 1);

  const activeLedger = ledgerEntries.filter((l) => l.status === 'recorded');
  const walletGross = activeLedger.reduce((acc, l) => acc + l.grossAmount, 0);
  const walletCommission = activeLedger.reduce((acc, l) => acc + l.commissionAmount, 0);
  const walletNet = activeLedger.reduce((acc, l) => acc + l.driverNetAmount, 0);

  // Strict gate: unverified / pending / needs_documents / rejected / guest accounts
  // MUST complete « Devenir conducteur » and obtain admin approval before publishing rides.
  if (!canDriverPublishRides(currentUser, isAdmin)) {
    return (
      <BecomeDriverView
        currentUser={currentUser}
        privateInfo={privateInfo}
        existingRequest={existingRequest}
        existingDocuments={driverDocuments}
        lang={lang}
        t={t}
        onRequireAuth={onRequireAuth}
        onDocumentUploaded={onDocumentUploaded}
        onSubmitApplication={onSubmitVerification}
        onRefreshStatus={onRefreshStatus}
      />
    );
  }

  if (!currentUser) {
    return null;
  }

  const toggleDay = (day: string) => {
    setRecurringDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    const validationErrors = validateRideInput(
      {
        type,
        originCity,
        originDistrict,
        destinationCity,
        destinationDistrict,
        departureDate,
        departureTime,
        seatsTotal,
        pricePerSeat: autoPricePerSeat,
        vehicleModel,
        notes,
        isRecurring,
        recurringDays,
      },
      pricingConfig
    );
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onPublishRide({
        driverId: currentUser.uid,
        driverName: currentUser.displayName,
        driverPhoto: currentUser.photoURL || '',
        driverVerified: currentUser.driverVerified,
        driverRating: currentUser.ratingAvg || 4.8,
        type,
        originCity,
        originDistrict,
        originLat: originObj.lat,
        originLng: originObj.lng,
        destinationCity,
        destinationDistrict,
        destinationLat: destObj.lat,
        destinationLng: destObj.lng,
        distanceKm: routeCalc.distanceKm,
        estimatedMinutes: routeCalc.estimatedMinutes,
        departureDate,
        departureTime,
        isRecurring,
        recurringDays: isRecurring ? recurringDays : [],
        seatsTotal: Math.min(maxSeats, Math.max(1, seatsTotal)),
        vehicleModel,
        vehicleColor,
        rules: [type === 'daily' ? 'Domicile–Travail' : 'Non-fumeur'],
        notes,
      });
      setSuccessMsg('Trajet publié avec succès dans la base de données M3ana.');
      setNotes('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Driver Verification Status */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-neutral-900 font-display">{t.navDriver}</h2>
          <p className="text-sm text-neutral-500 mt-1 flex items-center gap-2">
            <span>{currentUser.displayName}</span>
            <span>·</span>
            {currentUser.driverVerified ? (
              <span className="inline-flex items-center gap-1 text-[#047857] font-semibold">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                {t.verifiedDriver}
              </span>
            ) : currentUser.driverVerificationStatus === 'pending' ? (
              <span className="text-amber-700 font-medium">{t.pendingVerification}</span>
            ) : (
              <span className="text-neutral-600">Documents non encore vérifiés</span>
            )}
          </p>
        </div>

        {/* Sub-navigation tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-neutral-200/70 rounded-xl" role="tablist">
          {(
            [
              ['publish', t.publishRideTitle],
              ['rides', `Mes trajets (${driverRides.length})`],
              ['wallet', 'Portefeuille'],
              ['verify', 'Mon dossier'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => {
                setTab(key);
                setSuccessMsg('');
                setErrors({});
              }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === key ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* TAB 1: PUBLISH RIDE */}
      {tab === 'publish' && (
        <form
          onSubmit={handlePublish}
          className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-3 gap-8"
        >
          <div className="lg:col-span-2 space-y-5">
            <div className="flex items-center gap-2 p-1 bg-neutral-100 rounded-xl w-fit">
              <button
                type="button"
                onClick={() => setType('intercity')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  type === 'intercity' ? 'bg-white text-[#b91c1c] shadow-sm' : 'text-neutral-600'
                }`}
              >
                {t.typeIntercity}
              </button>
              <button
                type="button"
                onClick={() => setType('daily')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  type === 'daily' ? 'bg-white text-[#047857] shadow-sm' : 'text-neutral-600'
                }`}
              >
                {t.typeDaily}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="drv-from" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  {t.fromLabel}
                </label>
                <select
                  id="drv-from"
                  value={originCity}
                  onChange={(e) => {
                    setOriginCity(e.target.value);
                    const c = findCity(e.target.value);
                    if (c) setOriginDistrict(c.districts[0] || '');
                  }}
                  className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-xl bg-white"
                >
                  {MOROCCO_CITIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={originDistrict}
                  onChange={(e) => setOriginDistrict(e.target.value)}
                  placeholder={t.districtPlaceholder}
                  className="mt-2 w-full px-3 py-2 text-xs border border-neutral-200 rounded-xl"
                />
                {errors.originCity && <p className="mt-1 text-xs text-red-600">{errors.originCity}</p>}
              </div>

              <div>
                <label htmlFor="drv-to" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  {t.toLabel}
                </label>
                <select
                  id="drv-to"
                  value={destinationCity}
                  onChange={(e) => {
                    setDestinationCity(e.target.value);
                    const c = findCity(e.target.value);
                    if (c) setDestinationDistrict(c.districts[0] || '');
                  }}
                  className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-xl bg-white"
                >
                  {MOROCCO_CITIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={destinationDistrict}
                  onChange={(e) => setDestinationDistrict(e.target.value)}
                  placeholder={t.districtPlaceholder}
                  className="mt-2 w-full px-3 py-2 text-xs border border-neutral-200 rounded-xl"
                />
                {errors.destinationCity && <p className="mt-1 text-xs text-red-600">{errors.destinationCity}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label htmlFor="drv-date" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  {t.dateLabel}
                </label>
                <input
                  id="drv-date"
                  type="date"
                  value={departureDate}
                  onChange={(e) => setDepartureDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl"
                />
                {errors.departureDate && <p className="mt-1 text-xs text-red-600">{errors.departureDate}</p>}
              </div>
              <div>
                <label htmlFor="drv-time" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  {t.timeLabel}
                </label>
                <input
                  id="drv-time"
                  type="time"
                  value={departureTime}
                  onChange={(e) => setDepartureTime(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl"
                />
                {errors.departureTime && <p className="mt-1 text-xs text-red-600">{errors.departureTime}</p>}
              </div>
              <div>
                <label htmlFor="drv-seats" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  {t.seatsLabel} (1–{maxSeats})
                </label>
                <input
                  id="drv-seats"
                  type="number"
                  min={1}
                  max={maxSeats}
                  value={seatsTotal}
                  onChange={(e) =>
                    setSeatsTotal(Math.max(1, Math.min(maxSeats, Number(e.target.value) || 1)))
                  }
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl tabular-nums"
                />
                {errors.seatsTotal && <p className="mt-1 text-xs text-red-600">{errors.seatsTotal}</p>}
              </div>
              <div>
                <div className="block text-xs font-semibold text-neutral-700 mb-1.5 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-neutral-500" aria-hidden="true" />
                  <span>Prix / place (auto)</span>
                </div>
                <div
                  dir="ltr"
                  aria-label="Prix automatique verrouillé par M3ana"
                  className="w-full px-3 py-2 text-sm border border-neutral-200 bg-neutral-100 rounded-xl tabular-nums font-bold text-neutral-900 select-none"
                >
                  {autoPricePerSeat} DH
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="drv-vehicle" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  {t.vehicleLabel}
                </label>
                <input
                  id="drv-vehicle"
                  type="text"
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                  placeholder="ex: Dacia Sandero"
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl"
                />
                {errors.vehicleModel && <p className="mt-1 text-xs text-red-600">{errors.vehicleModel}</p>}
              </div>
              <div>
                <label htmlFor="drv-color" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Couleur
                </label>
                <input
                  id="drv-color"
                  type="text"
                  value={vehicleColor}
                  onChange={(e) => setVehicleColor(e.target.value)}
                  placeholder="ex: Blanc"
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl"
                />
              </div>
            </div>

            {/* Recurring commute */}
            <div className="space-y-2.5">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-neutral-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRecurring}
                  onChange={(e) => setIsRecurring(e.target.checked)}
                  className="rounded border-neutral-300"
                />
                Trajet régulier (domicile-travail, université, navette hebdomadaire)
              </label>
              {isRecurring && (
                <div className="flex flex-wrap gap-2">
                  {DAYS.map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        recurringDays.includes(day)
                          ? 'bg-neutral-900 text-white'
                          : 'bg-neutral-100 text-neutral-600'
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              )}
              {errors.recurringDays && <p className="text-xs text-red-600">{errors.recurringDays}</p>}
            </div>

            <div>
              <label htmlFor="drv-notes" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                {t.notesLabel}
              </label>
              <textarea
                id="drv-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                maxLength={400}
                placeholder="Point de rendez-vous, bagages acceptés, arrêts possibles..."
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl"
              />
              {errors.notes && <p className="mt-1 text-xs text-red-600">{errors.notes}</p>}
            </div>
          </div>

          {/* Live Commission & Distance Summary */}
          <aside className="rounded-2xl bg-neutral-50 border border-neutral-200 p-5 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-neutral-900">{t.commissionTitle}</h3>
                <p className="text-xs text-neutral-500 mt-1">
                  {routeCalc.distanceKm} km · {formatDuration(routeCalc.estimatedMinutes)}
                </p>
              </div>

              <div className="space-y-2.5 text-sm tabular-nums pt-3 border-t border-neutral-200">
                <div className="flex justify-between">
                  <span className="text-neutral-600">{t.commissionGross}</span>
                  <span className="font-semibold text-neutral-900">{split.totalAmount} DH</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-neutral-500">{t.commissionFee}</span>
                  <span className="font-medium text-neutral-700">-{split.commissionAmount} DH</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-neutral-200">
                  <span className="font-semibold text-[#047857]">{t.commissionNet}</span>
                  <span className="text-lg font-bold text-[#047857]">{split.driverNetAmount} DH</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-neutral-200 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2 text-neutral-800 font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#b91c1c]" aria-hidden="true" />
                    Tarif fixe M3ana
                  </span>
                  <span dir="ltr" className="tabular-nums">
                    {appliedRatePerKm.toFixed(2)} DH/km
                  </span>
                </div>
                <p className="text-[11px] text-neutral-500 leading-relaxed">
                  {t.autoPriceLockedNotice}
                </p>
                <div className="pt-1.5 border-t border-neutral-100 text-[11px] text-neutral-600 flex justify-between tabular-nums">
                  <span>Capacité légale covoiturage</span>
                  <span className="font-semibold text-neutral-800">Max {maxSeats} places</span>
                </div>
              </div>

              <p className="text-[11px] text-neutral-500 leading-relaxed flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{t.demoPaymentNotice}</span>
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 rounded-xl bg-[#b91c1c] text-white text-sm font-semibold hover:bg-[#991b1b] disabled:bg-neutral-300 transition-colors cursor-pointer"
            >
              {submitting ? 'Publication...' : t.publishRideBtn}
            </button>
          </aside>
        </form>
      )}

      {/* TAB 2: MY RIDES & PASSENGERS */}
      {tab === 'rides' && (
        <div className="space-y-4">
          {driverRides.length === 0 ? (
            <div className="bg-white border border-neutral-200 rounded-2xl p-10 text-center text-sm text-neutral-500">
              Aucun trajet publié depuis votre compte conducteur.
            </div>
          ) : (
            driverRides.map((r) => {
              const pax = driverBookings.filter((b) => b.rideId === r.id);
              return (
                <div key={r.id} className="bg-white border border-neutral-200 rounded-2xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-neutral-900 font-display">
                        {r.originCity} → {r.destinationCity}
                      </div>
                      <div className="text-xs text-neutral-500 tabular-nums">
                        {r.departureDate} · {r.departureTime} · {r.seatsAvailable}/{r.seatsTotal} places libres · {r.pricePerSeat} DH
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#047857]">{r.status}</span>
                  </div>
                  {pax.length > 0 && (
                    <div className="pt-3 border-t border-neutral-100 space-y-1.5 text-xs">
                      <div className="font-semibold text-neutral-700">Passagers inscrits :</div>
                      {pax.map((b) => (
                        <div key={b.id} className="flex justify-between text-neutral-600 tabular-nums">
                          <span>
                            {b.passengerName} ({b.seats} place(s))
                          </span>
                          <span className="font-medium text-neutral-800">
                            Net : {b.driverNetAmount} DH ({b.status})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: WALLET & COMMISSIONS */}
      {tab === 'wallet' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-neutral-200 rounded-2xl p-5">
              <div className="text-xs text-neutral-500">{t.commissionGross}</div>
              <div className="mt-1 text-2xl font-bold text-neutral-900 tabular-nums font-display">
                {walletGross} DH
              </div>
            </div>
            <div className="bg-white border border-neutral-200 rounded-2xl p-5">
              <div className="text-xs text-neutral-500">{t.commissionFee}</div>
              <div className="mt-1 text-2xl font-bold text-[#b91c1c] tabular-nums font-display">
                {walletCommission} DH
              </div>
            </div>
            <div className="bg-white border border-neutral-200 rounded-2xl p-5">
              <div className="text-xs text-neutral-500">{t.commissionNet}</div>
              <div className="mt-1 text-2xl font-bold text-[#047857] tabular-nums font-display">
                {walletNet} DH
              </div>
            </div>
          </div>

          <div className="bg-white border border-neutral-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-neutral-900">{t.driverWalletTitle}</h3>
              <span className="text-xs text-neutral-500">{t.demoModeBadge}</span>
            </div>
            {ledgerEntries.length === 0 ? (
              <p className="p-8 text-center text-sm text-neutral-500">
                Aucune écriture de commission enregistrée pour l’instant.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Trajet</th>
                      <th className="px-4 py-3 font-semibold">Brut</th>
                      <th className="px-4 py-3 font-semibold">Commission 10%</th>
                      <th className="px-4 py-3 font-semibold">Net conducteur</th>
                      <th className="px-4 py-3 font-semibold">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 tabular-nums">
                    {ledgerEntries.map((entry) => (
                      <tr key={entry.id}>
                        <td className="px-4 py-3 font-medium text-neutral-900">{entry.routeLabel}</td>
                        <td className="px-4 py-3">{entry.grossAmount} DH</td>
                        <td className="px-4 py-3 text-[#b91c1c]">{entry.commissionAmount} DH</td>
                        <td className="px-4 py-3 font-semibold text-[#047857]">{entry.driverNetAmount} DH</td>
                        <td className="px-4 py-3 text-neutral-600">
                          {entry.status === 'recorded' ? 'Enregistré (démo)' : 'Annulé'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: VERIFIED DOSSIER SUMMARY */}
      {tab === 'verify' && (
        <section className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-neutral-900">Mon dossier conducteur validé</h3>
              <p className="text-xs text-neutral-500 mt-1">
                Vos pièces d’identité et documents véhicule restent strictement privés et protégés.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 text-[#047857] text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              {t.verifiedDriver}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-4 space-y-1.5">
              <div className="font-bold text-neutral-900">Véhicule autorisé</div>
              <div className="text-neutral-700">{currentUser.vehicleModel || vehicleModel || '—'} · {currentUser.vehicleColor || vehicleColor || '—'}</div>
              <div className="text-neutral-700">Année : {currentUser.vehicleYear || '—'}</div>
              <div className="text-neutral-700">Plaque (privée) : {privateInfo?.vehiclePlate || existingRequest?.vehiclePlateMasked || '—'}</div>
            </div>
            <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-4 space-y-1.5">
              <div className="font-bold text-neutral-900">Contact & Conformité</div>
              <div className="text-neutral-700" dir="ltr">Téléphone : {privateInfo?.phone || existingRequest?.phoneMasked || '—'} {privateInfo?.phoneVerified ? '✓' : ''}</div>
              <div className="text-neutral-700">Ville : {currentUser.city}</div>
              <div className="text-[#047857] font-medium">Conditions légales covoiturage Maroc validées</div>
            </div>
          </div>

          {driverDocuments.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {driverDocuments.map((docItem) => (
                <div key={docItem.docType} className="rounded-xl border border-neutral-200 overflow-hidden bg-neutral-50">
                  <img
                    src={docItem.dataUrl}
                    alt={DRIVER_DOC_LABELS[docItem.docType]?.fr || docItem.docType}
                    className="w-full h-24 object-cover"
                  />
                  <div className="px-2.5 py-1.5 text-[11px] font-semibold text-neutral-700 truncate">
                    {DRIVER_DOC_LABELS[docItem.docType]?.fr || docItem.docType}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
