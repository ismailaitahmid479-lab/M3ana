import React, { useEffect, useState } from 'react';
import { ShieldAlert, SlidersHorizontal, Trash2 } from 'lucide-react';
import {
  Booking,
  DriverDocType,
  LedgerEntry,
  PricingConfig,
  Report,
  Ride,
  UserProfile,
  VerificationRequest,
} from '../types/m3ana';
import { Translations } from '../i18n/translations';
import {
  MAX_CARPOOL_SEATS,
  MOROCCO_FARE_GRID,
  calculateAutoRidePrice,
  calculateCommissionSplit,
  validatePricingConfig,
} from '../utils/commission';
import { AdminVerificationPanel } from './AdminVerificationPanel';
import { AdminRevenueSimulator } from './AdminRevenueSimulator';

interface Props {
  isAdmin: boolean;
  pricingConfig: PricingConfig;
  users: UserProfile[];
  rides: Ride[];
  bookings: Booking[];
  ledger: LedgerEntry[];
  reports: Report[];
  verifications: VerificationRequest[];
  t: Translations;
  onSavePricingConfig: (config: PricingConfig) => Promise<void>;
  onToggleSuspend: (uid: string, nextSuspended: boolean) => Promise<void>;
  onDecideVerification: (
    req: VerificationRequest,
    decision: 'approved' | 'needs_documents' | 'rejected',
    note: string,
    requestedDocs?: DriverDocType[]
  ) => Promise<void>;
  onResolveReport: (
    reportId: string,
    status: 'resolved' | 'dismissed',
    note: string
  ) => Promise<void>;
  onDeleteRide: (rideId: string) => Promise<void>;
}

export const AdminView: React.FC<Props> = ({
  isAdmin,
  pricingConfig,
  users,
  rides,
  bookings,
  ledger,
  reports,
  verifications,
  t,
  onSavePricingConfig,
  onToggleSuspend,
  onDecideVerification,
  onResolveReport,
  onDeleteRide,
}) => {
  const [section, setSection] = useState<'overview' | 'pricing' | 'simulator' | 'users' | 'verify' | 'reports'>('overview');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [draftPricing, setDraftPricing] = useState<PricingConfig>(pricingConfig);
  const [pricingErrors, setPricingErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setDraftPricing(pricingConfig);
  }, [pricingConfig]);

  if (!isAdmin) {
    return (
      <section className="max-w-lg mx-auto py-16 px-6 text-center bg-white border border-neutral-200 rounded-2xl">
        <ShieldAlert className="w-8 h-8 text-[#b91c1c] mx-auto" aria-hidden="true" />
        <h2 className="mt-3 text-xl font-bold text-neutral-900">Accès réservé à l’administrateur</h2>
        <p className="mt-2 text-sm text-neutral-600">
          Cet espace privé est protégé par les règles de sécurité Firestore et réservé au propriétaire de M3ana.
        </p>
      </section>
    );
  }

  const totalDrivers = users.filter((u) => u.role === 'driver' || u.driverVerified).length;
  const totalPassengers = users.filter((u) => u.role === 'passenger').length;
  const totalCommissions = ledger
    .filter((l) => l.status === 'recorded')
    .reduce((sum, l) => sum + l.commissionAmount, 0);

  const handleDeleteRide = async (rideId: string) => {
    setBusy(true);
    setNotice('');
    try {
      await onDeleteRide(rideId);
      setNotice('Annonce supprimée de Cloud Firestore.');
    } finally {
      setBusy(false);
    }
  };

  const handleSavePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice('');
    const errs = validatePricingConfig(draftPricing);
    setPricingErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setBusy(true);
    try {
      await onSavePricingConfig(draftPricing);
      setNotice(t.adminPricingSaved);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-neutral-900 font-display">{t.adminTitle}</h2>
          <p className="text-sm text-neutral-500 mt-1">
            Supervision des utilisateurs, vérifications conducteurs, commissions et signalements.
          </p>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
          {notice}
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          [t.statsUsers, users.length, 'text-neutral-900'],
          [t.statsDrivers, totalDrivers, 'text-[#047857]'],
          [t.statsPassengers, totalPassengers, 'text-neutral-900'],
          [t.statsRides, rides.length, 'text-neutral-900'],
          [t.statsBookings, bookings.length, 'text-neutral-900'],
          [t.statsCommissions, `${totalCommissions} DH`, 'text-[#b91c1c]'],
        ].map(([label, val, color]) => (
          <div key={String(label)} className="bg-white border border-neutral-200 rounded-2xl p-4">
            <div className="text-xs text-neutral-500">{label}</div>
            <div className={`mt-1 text-xl font-bold tabular-nums font-display ${color}`}>{val}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 p-1 bg-neutral-200/70 rounded-xl w-fit">
        {(
          [
            ['overview', 'Commissions & Trajets'],
            ['pricing', t.adminPricingTab],
            ['simulator', 'Simulateur'],
            ['users', `Utilisateurs (${users.length})`],
            ['verify', `Vérifications (${verifications.filter((v) => v.status === 'pending' || v.status === 'needs_documents').length})`],
            ['reports', `Signalements (${reports.filter((r) => r.status === 'open').length})`],
          ] as const
        ).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setSection(k)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              section === k ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-600'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {section === 'simulator' && (
        <AdminRevenueSimulator pricingConfig={pricingConfig} />
      )}

      {section === 'overview' && (
        <div className="space-y-6">
          <div className="bg-white border border-neutral-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-neutral-100 font-bold text-sm text-neutral-900">
              Journal des commissions M3ana (mode démonstration)
            </div>
            {ledger.length === 0 ? (
              <p className="p-8 text-sm text-neutral-500 text-center">Aucune commission enregistrée.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Trajet</th>
                      <th className="px-4 py-3 font-semibold">Brut</th>
                      <th className="px-4 py-3 font-semibold">Commission (10%)</th>
                      <th className="px-4 py-3 font-semibold">Net conducteur</th>
                      <th className="px-4 py-3 font-semibold">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 tabular-nums">
                    {ledger.map((l) => (
                      <tr key={l.id}>
                        <td className="px-4 py-3 font-medium text-neutral-900">{l.routeLabel}</td>
                        <td className="px-4 py-3">{l.grossAmount} DH</td>
                        <td className="px-4 py-3 text-[#b91c1c] font-semibold">{l.commissionAmount} DH</td>
                        <td className="px-4 py-3 text-[#047857]">{l.driverNetAmount} DH</td>
                        <td className="px-4 py-3 text-neutral-600">{l.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white border border-neutral-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-neutral-100 font-bold text-sm text-neutral-900">
              Trajets enregistrés ({rides.length})
            </div>
            {rides.length === 0 ? (
              <p className="p-8 text-sm text-neutral-500 text-center">Aucun trajet publié.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Trajet</th>
                      <th className="px-4 py-3 font-semibold">Conducteur</th>
                      <th className="px-4 py-3 font-semibold">Date</th>
                      <th className="px-4 py-3 font-semibold">Prix</th>
                      <th className="px-4 py-3 font-semibold">Statut</th>
                      <th className="px-4 py-3 font-semibold text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 tabular-nums">
                    {rides.map((r) => (
                      <tr key={r.id}>
                        <td className="px-4 py-3 font-medium text-neutral-900">
                          {r.originCity} → {r.destinationCity}
                          {r.id.startsWith('demo_') && (
                            <span className="ms-2 text-[11px] font-semibold text-[#b91c1c]">
                              (ancien démo)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-neutral-600">{r.driverName}</td>
                        <td className="px-4 py-3 text-neutral-600">{r.departureDate} · {r.departureTime}</td>
                        <td className="px-4 py-3 font-semibold">{r.pricePerSeat} DH</td>
                        <td className="px-4 py-3 text-neutral-600">{r.status}</td>
                        <td className="px-4 py-3 text-end">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteRide(r.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 text-[#b91c1c] text-xs font-semibold hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Supprimer
                          </button>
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

      {section === 'pricing' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSavePricing}
            className="lg:col-span-5 bg-white border border-neutral-200 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#b91c1c]" aria-hidden="true" />
              <h3 className="text-base font-bold text-neutral-900">{t.adminPricingTab}</h3>
            </div>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Le tarif défini ici s’applique automatiquement au calcul de chaque trajet. Les conducteurs ne peuvent pas modifier le prix et les passagers ne voient jamais la commission de 10 %.
            </p>

            <div>
              <label htmlFor="adm-intercity-rate" className="block text-xs font-semibold text-neutral-700 mb-1">
                Tarif interurbain (DH / km) — 0,20 à 0,90
              </label>
              <input
                id="adm-intercity-rate"
                type="number"
                step="0.01"
                min={0.2}
                max={0.9}
                value={draftPricing.intercityRatePerKm}
                onChange={(e) =>
                  setDraftPricing((p) => ({ ...p, intercityRatePerKm: Number(e.target.value) }))
                }
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl tabular-nums font-semibold"
              />
              {pricingErrors.intercityRatePerKm && (
                <p className="mt-1 text-xs text-red-600">{pricingErrors.intercityRatePerKm}</p>
              )}
            </div>

            <div>
              <label htmlFor="adm-daily-rate" className="block text-xs font-semibold text-neutral-700 mb-1">
                Tarif quotidien urbain (DH / km) — 0,30 à 1,50
              </label>
              <input
                id="adm-daily-rate"
                type="number"
                step="0.05"
                min={0.3}
                max={1.5}
                value={draftPricing.dailyRatePerKm}
                onChange={(e) =>
                  setDraftPricing((p) => ({ ...p, dailyRatePerKm: Number(e.target.value) }))
                }
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl tabular-nums font-semibold"
              />
              {pricingErrors.dailyRatePerKm && (
                <p className="mt-1 text-xs text-red-600">{pricingErrors.dailyRatePerKm}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="adm-min-fare" className="block text-xs font-semibold text-neutral-700 mb-1">
                  Minimum (DH)
                </label>
                <input
                  id="adm-min-fare"
                  type="number"
                  min={5}
                  max={25}
                  value={draftPricing.minFareDh}
                  onChange={(e) =>
                    setDraftPricing((p) => ({ ...p, minFareDh: Number(e.target.value) }))
                  }
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl tabular-nums"
                />
                {pricingErrors.minFareDh && (
                  <p className="mt-1 text-xs text-red-600">{pricingErrors.minFareDh}</p>
                )}
              </div>
              <div>
                <label htmlFor="adm-max-fare" className="block text-xs font-semibold text-neutral-700 mb-1">
                  Plafond / place (DH)
                </label>
                <input
                  id="adm-max-fare"
                  type="number"
                  min={40}
                  max={400}
                  value={draftPricing.maxPricePerSeatDh}
                  onChange={(e) =>
                    setDraftPricing((p) => ({ ...p, maxPricePerSeatDh: Number(e.target.value) }))
                  }
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl tabular-nums"
                />
                {pricingErrors.maxPricePerSeatDh && (
                  <p className="mt-1 text-xs text-red-600">{pricingErrors.maxPricePerSeatDh}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="adm-max-seats" className="block text-xs font-semibold text-neutral-700 mb-1">
                Places max / véhicule (législation Maroc : 1–{MAX_CARPOOL_SEATS})
              </label>
              <input
                id="adm-max-seats"
                type="number"
                min={1}
                max={MAX_CARPOOL_SEATS}
                value={draftPricing.maxSeatsPerRide}
                onChange={(e) =>
                  setDraftPricing((p) => ({ ...p, maxSeatsPerRide: Number(e.target.value) }))
                }
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl tabular-nums"
              />
              {pricingErrors.maxSeatsPerRide && (
                <p className="mt-1 text-xs text-red-600">{pricingErrors.maxSeatsPerRide}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full h-11 rounded-xl bg-[#b91c1c] text-white text-sm font-semibold hover:bg-[#991b1b] disabled:bg-neutral-300 cursor-pointer"
            >
              {busy ? 'Enregistrement...' : 'Enregistrer et appliquer le tarif'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-neutral-100 font-bold text-sm text-neutral-900">
              Aperçu en direct (vue administrateur privée avec commission 10 %)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs">
                <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold text-start">Axe</th>
                    <th className="px-4 py-3 font-semibold text-start">Distance</th>
                    <th className="px-4 py-3 font-semibold text-start">Prix passager</th>
                    <th className="px-4 py-3 font-semibold text-start">M3ana 10 %</th>
                    <th className="px-4 py-3 font-semibold text-end">Net conducteur</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 tabular-nums">
                  {MOROCCO_FARE_GRID.map((row) => {
                    const price = calculateAutoRidePrice(row.distanceKm, row.type, draftPricing);
                    const split = calculateCommissionSplit(price, 1);
                    return (
                      <tr key={row.id}>
                        <td className="px-4 py-2.5 font-medium text-neutral-900">{row.labelFr}</td>
                        <td className="px-4 py-2.5 text-neutral-600">{row.distanceKm} km</td>
                        <td className="px-4 py-2.5 font-bold text-neutral-900">{split.totalAmount} DH</td>
                        <td className="px-4 py-2.5 text-[#b91c1c] font-semibold">-{split.commissionAmount} DH</td>
                        <td className="px-4 py-2.5 text-end font-bold text-[#047857]">{split.driverNetAmount} DH</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {section === 'users' && (
        <div className="bg-white border border-neutral-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Nom</th>
                  <th className="px-4 py-3 font-semibold">Ville</th>
                  <th className="px-4 py-3 font-semibold">Rôle</th>
                  <th className="px-4 py-3 font-semibold">Vérifié</th>
                  <th className="px-4 py-3 font-semibold">Statut</th>
                  <th className="px-4 py-3 font-semibold text-end">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {users.map((u) => (
                  <tr key={u.uid}>
                    <td className="px-4 py-3 font-medium text-neutral-900">{u.displayName}</td>
                    <td className="px-4 py-3 text-neutral-600">{u.city}</td>
                    <td className="px-4 py-3 text-neutral-600">{u.role}</td>
                    <td className="px-4 py-3">{u.driverVerified ? 'Oui' : 'Non'}</td>
                    <td className="px-4 py-3">{u.suspended ? 'Suspendu' : 'Actif'}</td>
                    <td className="px-4 py-3 text-end">
                      <button
                        type="button"
                        onClick={() => onToggleSuspend(u.uid, !u.suspended)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          u.suspended
                            ? 'bg-emerald-50 text-[#047857]'
                            : 'bg-red-50 text-[#b91c1c]'
                        }`}
                      >
                        {u.suspended ? t.reactivate : t.suspend}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'verify' && (
        <AdminVerificationPanel
          verifications={verifications}
          t={t}
          onDecideVerification={onDecideVerification}
        />
      )}

      {section === 'reports' && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <div className="bg-white border border-neutral-200 rounded-2xl p-8 text-center text-sm text-neutral-500">
              Aucun signalement ouvert.
            </div>
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="bg-white border border-neutral-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1 text-xs">
                  <div className="text-sm font-bold text-neutral-900">{rep.reason}</div>
                  <div className="text-neutral-600">{rep.details || 'Aucun détail supplémentaire.'}</div>
                  <div className="text-neutral-500">
                    Par {rep.reporterName} · Cible : {rep.targetType} ({rep.targetId}) · Statut : {rep.status}
                  </div>
                </div>
                {rep.status === 'open' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onResolveReport(rep.id, 'resolved', 'Traité par M3ana')}
                      className="px-3.5 py-2 rounded-xl bg-neutral-900 text-white text-xs font-semibold cursor-pointer"
                    >
                      {t.resolve}
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveReport(rep.id, 'dismissed', 'Classé sans suite')}
                      className="px-3.5 py-2 rounded-xl border border-neutral-300 text-neutral-700 text-xs font-semibold cursor-pointer"
                    >
                      Classer
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
