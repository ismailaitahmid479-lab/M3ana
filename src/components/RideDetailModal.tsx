import React, { useState } from 'react';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  Clock,
  Flag,
  MapPin,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { AppLanguage, Review, Ride, UserProfile } from '../types/m3ana';
import { Translations } from '../i18n/translations';
import { calculateCommissionSplit, formatDuration } from '../utils/commission';
import { getCityLabel } from '../data/moroccoCities';
import { MoroccoMap } from './MoroccoMap';

interface Props {
  ride: Ride;
  reviews: Review[];
  currentUser: UserProfile | null;
  lang: AppLanguage;
  t: Translations;
  onClose: () => void;
  onConfirmBooking: (ride: Ride, seats: number) => Promise<void>;
  onRequireAuth: () => void;
  onSubmitReport: (targetType: 'ride' | 'user', targetId: string, reason: string, details: string) => Promise<void>;
}

export const RideDetailModal: React.FC<Props> = ({
  ride,
  reviews,
  currentUser,
  lang,
  t,
  onClose,
  onConfirmBooking,
  onRequireAuth,
  onSubmitReport,
}) => {
  const [seats, setSeats] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedDone, setBookedDone] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('Prix non conforme au covoiturage');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSent, setReportSent] = useState(false);

  const split = calculateCommissionSplit(ride.pricePerSeat, seats);
  const driverReviews = reviews.filter((r) => r.driverId === ride.driverId);
  const isOwnRide = currentUser?.uid === ride.driverId;

  const handleBook = async () => {
    setError('');
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (isOwnRide) {
      setError('Vous ne pouvez pas réserver votre propre trajet.');
      return;
    }
    if (seats < 1 || seats > ride.seatsAvailable) {
      setError('Nombre de places invalide.');
      return;
    }
    setSubmitting(true);
    try {
      await onConfirmBooking(ride, seats);
      setBookedDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la réservation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitReport('ride', ride.id, reportReason, reportDetails);
      setReportSent(true);
      setReportDetails('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors du signalement.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ride-modal-title"
    >
      <div className="w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white border border-neutral-200">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 bg-white border-b border-neutral-100">
          <div className="min-w-0">
            <h2 id="ride-modal-title" className="text-lg font-bold text-neutral-900 font-display truncate">
              {getCityLabel(ride.originCity, lang)} → {getCityLabel(ride.destinationCity, lang)}
            </h2>
            <p className="text-xs text-neutral-500 tabular-nums">
              {ride.departureDate} · {ride.departureTime} · {ride.distanceKm} km · {formatDuration(ride.estimatedMinutes)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Map Preview */}
          <MoroccoMap rides={[ride]} selectedRideId={ride.id} heightClass="h-[220px]" />

          {/* Pickup / Dropoff */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-100">
              <div className="text-xs text-neutral-500 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#b91c1c]" aria-hidden="true" />
                {t.fromLabel}
              </div>
              <div className="mt-1 font-semibold text-neutral-900">{ride.originCity}</div>
              <div className="text-xs text-neutral-600">{ride.originDistrict || 'Centre-ville'}</div>
            </div>
            <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-100">
              <div className="text-xs text-neutral-500 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                {t.toLabel}
              </div>
              <div className="mt-1 font-semibold text-neutral-900">{ride.destinationCity}</div>
              <div className="text-xs text-neutral-600">{ride.destinationDistrict || 'Centre-ville'}</div>
            </div>
          </div>

          {/* Driver Info */}
          <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-neutral-100">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-neutral-900 text-white flex items-center justify-center font-bold text-sm">
                {ride.driverName.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-1.5 font-bold text-neutral-900">
                  <span>{ride.driverName}</span>
                  {ride.driverVerified && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#047857]">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      {t.verifiedDriver}
                    </span>
                  )}
                </div>
                <div className="text-xs text-neutral-500 flex flex-wrap items-center gap-2 mt-0.5">
                  <span className="inline-flex items-center gap-1 tabular-nums text-neutral-700 font-medium">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                    {ride.driverRating > 0 ? ride.driverRating.toFixed(1) : 'Nouveau'}
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Car className="w-3.5 h-3.5" aria-hidden="true" />
                    {ride.vehicleModel} ({ride.vehicleColor})
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowReport((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-red-700 cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" aria-hidden="true" />
              {t.reportIssue}
            </button>
          </div>

          {ride.notes && (
            <div>
              <h3 className="text-xs font-semibold text-neutral-500 mb-1.5">{t.notesLabel}</h3>
              <p className="text-sm text-neutral-700 leading-relaxed">{ride.notes}</p>
            </div>
          )}

          {ride.rules.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600">
              {ride.rules.map((rule, idx) => (
                <React.Fragment key={rule}>
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <span>{rule}</span>
                </React.Fragment>
              ))}
            </div>
          )}

          {/* Passenger Final Price Summary (No commission shown to passengers) */}
          <div className="rounded-2xl bg-neutral-50 border border-neutral-200 p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-neutral-900">{t.autoPriceTitle}</h3>
                <p className="text-xs text-neutral-600 mt-0.5">{t.autoPriceDesc}</p>
              </div>
              <span className="text-xs font-semibold text-[#047857] shrink-0">{t.demoModeBadge}</span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <label htmlFor="booking-seats" className="text-sm font-medium text-neutral-700">
                {t.seatsLabel} ({ride.seatsAvailable} max)
              </label>
              <select
                id="booking-seats"
                value={seats}
                onChange={(e) => setSeats(Number(e.target.value))}
                className="px-3 py-2 text-sm font-semibold bg-white border border-neutral-300 rounded-xl tabular-nums"
              >
                {Array.from({ length: Math.max(1, ride.seatsAvailable) }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'place' : 'places'}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 pt-3 border-t border-neutral-200 text-sm tabular-nums">
              <div className="flex justify-between text-neutral-600 text-xs">
                <span>Prix par place ({ride.distanceKm} km)</span>
                <span dir="ltr" className="font-semibold text-neutral-800">{split.pricePerSeat} DH</span>
              </div>
              <div className="flex justify-between text-neutral-900 font-bold text-base">
                <span>{t.totalToPayLabel}</span>
                <span dir="ltr">{split.totalAmount} DH</span>
              </div>
            </div>

            <p className="text-[11px] text-neutral-500 leading-relaxed flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t.demoPaymentNotice}</span>
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {bookedDone ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 space-y-1">
              <div className="font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                Réservation confirmée (mode démonstration)
              </div>
              <p className="text-xs text-emerald-800">
                Retrouvez votre reçu (<span dir="ltr" className="font-semibold">{split.totalAmount} DH</span>) et la messagerie conducteur dans votre Espace Passager.
              </p>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleBook}
                disabled={submitting || ride.seatsAvailable === 0 || isOwnRide}
                className="flex-1 h-12 px-6 rounded-xl bg-[#b91c1c] text-white text-sm font-semibold hover:bg-[#991b1b] disabled:bg-neutral-300 transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Confirmation...'
                  : `${t.confirmBooking} · ${split.totalAmount} DH`}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="h-12 px-5 rounded-xl bg-white border border-neutral-300 text-neutral-700 text-sm font-semibold hover:bg-neutral-50 cursor-pointer"
              >
                Fermer
              </button>
            </div>
          )}

          {/* Report Form */}
          {showReport && (
            <form onSubmit={handleReport} className="p-4 rounded-xl bg-red-50/50 border border-red-200 space-y-3">
              <h4 className="text-sm font-bold text-neutral-900">Signaler ce trajet</h4>
              {reportSent ? (
                <p className="text-xs text-[#047857] font-medium">
                  Signalement transmis à l’équipe d’administration M3ana.
                </p>
              ) : (
                <>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-neutral-300 rounded-xl"
                  >
                    <option>Prix non conforme au covoiturage</option>
                    <option>Soupçon de transport non autorisé</option>
                    <option>Comportement inapproprié</option>
                    <option>Informations erronées</option>
                  </select>
                  <textarea
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Précisez la situation..."
                    maxLength={600}
                    rows={2}
                    className="w-full px-3 py-2 text-sm bg-white border border-neutral-300 rounded-xl"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 rounded-lg bg-neutral-900 text-white text-xs font-semibold cursor-pointer"
                  >
                    Envoyer le signalement
                  </button>
                </>
              )}
            </form>
          )}

          {/* Reviews */}
          <div className="pt-2 space-y-3">
            <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-neutral-400 hidden" aria-hidden="true" />
              {t.reviewsTitle} ({driverReviews.length})
            </h3>
            {driverReviews.length === 0 ? (
              <p className="text-xs text-neutral-500">Aucun avis publié pour ce conducteur pour l’instant.</p>
            ) : (
              <div className="divide-y divide-neutral-100">
                {driverReviews.map((rev) => (
                  <div key={rev.id} className="py-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-neutral-900">{rev.passengerName}</span>
                      <span className="inline-flex items-center gap-1 tabular-nums text-neutral-700 font-medium">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                        {rev.rating}/5
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-neutral-600">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
