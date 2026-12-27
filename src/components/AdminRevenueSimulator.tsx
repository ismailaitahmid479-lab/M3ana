import React, { useMemo, useState } from 'react';
import { Calculator, Info } from 'lucide-react';
import { PricingConfig } from '../types/m3ana';
import {
  SIMULATION_SCENARIO_RIDES_PER_DAY,
  buildRoutePresets,
  calculateMonthlyRevenueProjection,
} from '../utils/revenueSimulator';

interface Props {
  pricingConfig: PricingConfig;
}

const fmtDh = (val: number) => `${val.toLocaleString('fr-FR')} DH`;

export const AdminRevenueSimulator: React.FC<Props> = ({ pricingConfig }) => {
  const presets = useMemo(() => buildRoutePresets(pricingConfig), [pricingConfig]);
  const defaultCasaRabat = presets.find((p) => p.id === 'casa_rabat')?.pricePerSeatDh ?? 40;

  const [ridesPerDay, setRidesPerDay] = useState(20);
  const [avgSeats, setAvgSeats] = useState(2.5);
  const [avgPrice, setAvgPrice] = useState(defaultCasaRabat);
  const [pspFeePct, setPspFeePct] = useState(1.5);

  const projection = useMemo(
    () =>
      calculateMonthlyRevenueProjection({
        ridesPerDay,
        avgSeatsPerRide: avgSeats,
        avgPricePerSeatDh: avgPrice,
        pspFeeRatePct: pspFeePct,
      }),
    [ridesPerDay, avgSeats, avgPrice, pspFeePct]
  );

  return (
    <div className="space-y-6">
      {/* Top KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-neutral-200 rounded-2xl p-4">
          <div className="text-xs text-neutral-500">Volume brut / mois</div>
          <div className="mt-1 text-xl font-bold tabular-nums font-display text-neutral-900">
            {fmtDh(projection.grossVolumePerMonthDh)}
          </div>
          <div className="mt-1 text-[11px] text-neutral-500 tabular-nums">
            {projection.bookedSeatsPerMonth.toLocaleString('fr-FR')} places · {projection.ridesPerMonth.toLocaleString('fr-FR')} trajets
          </div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-2xl p-4">
          <div className="text-xs text-neutral-500">Commission brute (10 %)</div>
          <div className="mt-1 text-xl font-bold tabular-nums font-display text-[#b91c1c]">
            {fmtDh(projection.monthlyGrossCommissionDh)}
          </div>
          <div className="mt-1 text-[11px] text-neutral-500 tabular-nums">
            {projection.commissionPerSeatDh} DH / place · {projection.driverNetPerSeatDh} DH net conducteur
          </div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-2xl p-4">
          <div className="text-xs text-neutral-500">Frais paiement estimés ({pspFeePct.toFixed(1)} %)</div>
          <div className="mt-1 text-xl font-bold tabular-nums font-display text-neutral-700">
            -{fmtDh(projection.monthlyPspFeeEstimateDh)}
          </div>
          <div className="mt-1 text-[11px] text-neutral-500">
            Hypothèse PSP (CMI / Payzone / Naps)
          </div>
        </div>

        <div className="bg-white border border-emerald-200 rounded-2xl p-4">
          <div className="text-xs text-[#047857] font-semibold">Revenu net estimé / mois</div>
          <div className="mt-1 text-2xl font-bold tabular-nums font-display text-[#047857]">
            {fmtDh(projection.monthlyNetRevenueDh)}
          </div>
          <div className="mt-1 text-[11px] text-neutral-600 tabular-nums">
            Soit <span className="font-semibold text-neutral-900">{fmtDh(projection.annualNetRevenueDh)}</span> / an
          </div>
        </div>
      </div>

      {/* Controls + Scenario Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-[#b91c1c]" aria-hidden="true" />
            <h3 className="text-base font-bold text-neutral-900">Paramètres de simulation</h3>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="sim-rides" className="font-semibold text-neutral-700">
                Trajets confirmés par jour
              </label>
              <span className="font-bold text-neutral-900 tabular-nums">{ridesPerDay} / jour</span>
            </div>
            <input
              id="sim-rides"
              type="range"
              min={1}
              max={500}
              step={1}
              value={ridesPerDay}
              onChange={(e) => setRidesPerDay(Number(e.target.value))}
              className="w-full accent-[#b91c1c] cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="sim-seats" className="font-semibold text-neutral-700">
                Places réservées en moyenne / trajet
              </label>
              <span className="font-bold text-neutral-900 tabular-nums">{avgSeats.toFixed(1)} places</span>
            </div>
            <input
              id="sim-seats"
              type="range"
              min={1}
              max={4}
              step={0.5}
              value={avgSeats}
              onChange={(e) => setAvgSeats(Number(e.target.value))}
              className="w-full accent-[#b91c1c] cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="sim-price" className="font-semibold text-neutral-700">
                Prix moyen par place (DH)
              </label>
              <span className="font-bold text-neutral-900 tabular-nums">{avgPrice} DH</span>
            </div>
            <input
              id="sim-price"
              type="number"
              min={5}
              max={400}
              value={avgPrice}
              onChange={(e) => setAvgPrice(Math.max(5, Math.min(400, Number(e.target.value) || 5)))}
              className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl tabular-nums font-semibold"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setAvgPrice(preset.pricePerSeatDh)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border transition-colors ${
                    avgPrice === preset.pricePerSeatDh
                      ? 'bg-neutral-900 text-white border-neutral-900'
                      : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                  }`}
                >
                  {preset.label} · {preset.pricePerSeatDh} DH
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="sim-psp" className="font-semibold text-neutral-700">
                Frais prestataire de paiement estimés
              </label>
              <span className="font-bold text-neutral-900 tabular-nums">{pspFeePct.toFixed(1)} %</span>
            </div>
            <input
              id="sim-psp"
              type="range"
              min={0}
              max={3}
              step={0.1}
              value={pspFeePct}
              onChange={(e) => setPspFeePct(Number(e.target.value))}
              className="w-full accent-[#047857] cursor-pointer"
            />
          </div>

          <div className="pt-3 border-t border-neutral-100 flex items-start gap-2 text-[11px] text-neutral-500 leading-relaxed">
            <Info className="w-4 h-4 shrink-0 text-neutral-400 mt-0.5" aria-hidden="true" />
            <span>
              Projections indicatives basées sur 30 jours et la commission de 10 % déduite au conducteur (hors impôts et coûts d’exploitation). Les paiements réels restent désactivés en attente de validation juridique au Maroc.
            </span>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-100">
            <h3 className="font-bold text-sm text-neutral-900">
              Comparaison de scénarios mensuels (base : {avgSeats.toFixed(1)} places · {avgPrice} DH / place)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200">
                <tr>
                  <th className="px-4 py-3 font-semibold text-start">Palier</th>
                  <th className="px-4 py-3 font-semibold text-start">Trajets / j</th>
                  <th className="px-4 py-3 font-semibold text-start">Volume brut</th>
                  <th className="px-4 py-3 font-semibold text-start">Comm. 10 %</th>
                  <th className="px-4 py-3 font-semibold text-end">Net estimé / mois</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 tabular-nums">
                {SIMULATION_SCENARIO_RIDES_PER_DAY.map((sc) => {
                  const row = calculateMonthlyRevenueProjection({
                    ridesPerDay: sc.ridesPerDay,
                    avgSeatsPerRide: avgSeats,
                    avgPricePerSeatDh: avgPrice,
                    pspFeeRatePct: pspFeePct,
                  });
                  const isActive = sc.ridesPerDay === ridesPerDay;
                  return (
                    <tr
                      key={sc.id}
                      onClick={() => setRidesPerDay(sc.ridesPerDay)}
                      className={`cursor-pointer transition-colors ${
                        isActive ? 'bg-emerald-50/60' : 'hover:bg-neutral-50'
                      }`}
                    >
                      <td className="px-4 py-3 font-semibold text-neutral-900">{sc.label}</td>
                      <td className="px-4 py-3 text-neutral-600">{sc.ridesPerDay}</td>
                      <td className="px-4 py-3 text-neutral-700">{fmtDh(row.grossVolumePerMonthDh)}</td>
                      <td className="px-4 py-3 font-semibold text-[#b91c1c]">{fmtDh(row.monthlyGrossCommissionDh)}</td>
                      <td className="px-4 py-3 text-end font-bold text-[#047857]">
                        {fmtDh(row.monthlyNetRevenueDh)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3.5 border-t border-neutral-100 text-[11px] text-neutral-500">
            Cliquez sur une ligne pour appliquer le volume correspondant au simulateur. Cet outil est strictement privé dans l’espace Administrateur.
          </div>
        </div>
      </div>
    </div>
  );
};
