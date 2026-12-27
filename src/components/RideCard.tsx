import React from 'react';
import { ArrowRight, CheckCircle2, Clock, Repeat, Star, Users } from 'lucide-react';
import { AppLanguage, Ride } from '../types/m3ana';
import { Translations } from '../i18n/translations';
import { getCityLabel } from '../data/moroccoCities';
import { formatDuration } from '../utils/commission';

interface Props {
  ride: Ride;
  lang: AppLanguage;
  t: Translations;
  onSelect: (ride: Ride) => void;
  isSelected?: boolean;
}

export const RideCard: React.FC<Props> = ({ ride, lang, t, onSelect, isSelected }) => {
  const isDaily = ride.type === 'daily';
  const fromCity = getCityLabel(ride.originCity, lang);
  const toCity = getCityLabel(ride.destinationCity, lang);
  const seatsLabel =
    ride.seatsAvailable === 1 ? `1 ${t.seatLeft}` : `${ride.seatsAvailable} ${t.seatsLeft}`;

  return (
    <article
      className={`group bg-white rounded-2xl border transition-all duration-150 ${
        isSelected
          ? 'border-[#b91c1c] ring-1 ring-[#b91c1c]/20'
          : 'border-neutral-200 hover:border-neutral-300'
      }`}
    >
      <div className="p-5 sm:p-6 flex flex-col gap-4">
        {/* Top quiet metadata line (zero-pill rule) */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`font-semibold ${isDaily ? 'text-[#047857]' : 'text-[#b91c1c]'}`}>
              {isDaily ? t.typeDaily : t.typeIntercity}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{ride.distanceKm} km</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {formatDuration(ride.estimatedMinutes)}
            </span>
            {ride.isRecurring && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-neutral-700 font-medium">
                  <Repeat className="w-3 h-3" aria-hidden="true" />
                  {t.recurringLabel}
                </span>
              </>
            )}
          </div>
          <span className="tabular-nums font-medium text-neutral-600">
            {ride.departureDate} · {ride.departureTime}
          </span>
        </div>

        {/* Route & Price */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5 text-lg sm:text-xl font-bold text-neutral-900 font-display tracking-tight">
              <span className="truncate">{fromCity}</span>
              <ArrowRight
                className={`w-4 h-4 shrink-0 text-neutral-400 ${lang === 'ar' ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
              <span className="truncate">{toCity}</span>
            </div>
            <p className="mt-1 text-sm text-neutral-500 truncate">
              {ride.originDistrict || fromCity} → {ride.destinationDistrict || toCity}
            </p>
          </div>

          <div className="flex sm:flex-col items-baseline sm:items-end justify-between gap-1 shrink-0">
            <div className="text-2xl font-bold text-neutral-900 tabular-nums font-display">
              {ride.pricePerSeat} <span className="text-sm font-semibold text-neutral-500">DH</span>
            </div>
            <span className="text-xs text-neutral-500">{t.perSeat}</span>
          </div>
        </div>

        {/* Hairline divider + Driver + CTA */}
        <div className="pt-4 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-neutral-100 text-neutral-800 flex items-center justify-center font-bold text-sm shrink-0">
              {ride.driverName
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-neutral-900 truncate">
                <span className="truncate">{ride.driverName}</span>
                {ride.driverVerified && (
                  <CheckCircle2
                    className="w-4 h-4 text-[#047857] shrink-0"
                    aria-label={t.verifiedDriver}
                  />
                )}
              </div>
              <div className="flex items-center gap-2 text-xs text-neutral-500">
                <span className="inline-flex items-center gap-1 tabular-nums font-medium text-neutral-700">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                  {ride.driverRating > 0 ? ride.driverRating.toFixed(1) : '—'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{ride.vehicleModel}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span
              className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums ${
                ride.seatsAvailable === 0 ? 'text-red-600' : 'text-neutral-600'
              }`}
            >
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              {seatsLabel}
            </span>
            <button
              type="button"
              onClick={() => onSelect(ride)}
              disabled={ride.seatsAvailable === 0}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#b91c1c] rounded-xl hover:bg-[#991b1b] disabled:bg-neutral-300 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {ride.seatsAvailable === 0 ? 'Complet' : t.bookSeat}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
