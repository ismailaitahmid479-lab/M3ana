import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { AppLanguage, PricingConfig } from '../types/m3ana';
import { Translations } from '../i18n/translations';
import { M3anaLogo } from './M3anaLogo';

const HERO_BANNER_SRC = '/src/assets/images/m3ana_hero_banner_1798364308976.jpg';

interface Props {
  lang: AppLanguage;
  t: Translations;
  pricingConfig: PricingConfig;
  casaRabatPrice: number;
  isApprovedDriver: boolean;
  onDriverClick: () => void;
  onMapClick: () => void;
}

export const HeroBanner: React.FC<Props> = ({
  lang,
  t,
  pricingConfig,
  casaRabatPrice,
  isApprovedDriver,
  onDriverClick,
  onMapClick,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const isArabic = lang === 'ar';
  const alignClass = isArabic ? 'text-right' : 'text-left';

  return (
    <section
      aria-label="M3ana – معانا"
      className="relative w-full rounded-3xl overflow-hidden bg-[#0a0f12] text-white min-h-[430px] sm:min-h-[470px] lg:min-h-[500px] flex flex-col justify-between border border-neutral-800/60"
    >
      {/* Full-bleed cinematic Moroccan highway photography */}
      {!imgFailed ? (
        <img
          src={HERO_BANNER_SRC}
          alt="سفر مشترك عبر الطريق الساحلي المغربي عند الغروب"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover object-[center_64%] transition-transform duration-500 ${
            isArabic ? '-scale-x-100' : ''
          }`}
        />
      ) : (
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#0a0f12] via-[#132220] to-[#3f1113]"
          aria-hidden="true"
        />
      )}

      {/* Measured contrast scrims guaranteeing WCAG AA+ legibility in LTR and RTL */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#090d0f]/45 sm:bg-transparent"
      />
      <div
        aria-hidden="true"
        className={`absolute inset-0 ${
          isArabic
            ? 'bg-gradient-to-l from-[#090d0f]/95 via-[#090d0f]/75 to-[#090d0f]/15'
            : 'bg-gradient-to-r from-[#090d0f]/95 via-[#090d0f]/75 to-[#090d0f]/15'
        }`}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#090d0f]/90 via-transparent to-[#090d0f]/35"
      />

      {/* Main Content */}
      <div className="relative z-10 flex-1 p-6 sm:p-10 lg:p-12 flex flex-col justify-center gap-6">
        <div className="max-w-xl space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <M3anaLogo variant="lockup" theme="dark" />
          </div>

          <p
            dir="rtl"
            lang="ar"
            className={`font-arabic text-sm sm:text-base font-semibold text-emerald-300 tracking-normal ${alignClass}`}
          >
            {isArabic
              ? 'في جميع أنحاء المغرب · بين المدن وتنقل يومي'
              : 'معانا في كل طريق · في جميع أنحاء المغرب'}
          </p>

          {isArabic ? (
            <div className="space-y-3">
              <h1 className="font-arabic text-[clamp(2rem,4vw,3.3rem)] font-bold leading-[1.2] tracking-normal text-balance text-white text-right">
                {t.heroTitle}
              </h1>
              <p className="font-arabic text-sm sm:text-base text-neutral-200 leading-relaxed max-w-lg text-right">
                {t.heroSubtitle}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <h1
                dir="rtl"
                lang="ar"
                className="font-arabic text-[clamp(1.95rem,3.5vw,3.1rem)] font-bold leading-[1.22] tracking-normal text-balance text-white text-left"
              >
                شارك طريقك بين مدن المغرب بكل أمان
              </h1>
              <p
                dir="rtl"
                lang="ar"
                className="font-arabic text-sm sm:text-base text-neutral-100/95 leading-relaxed max-w-lg text-left"
              >
                رحلات بين المدن وتنقلات يومية للعمل والجامعة بتسعيرة تلقائية عادلة وسائقين موثّقين.
              </p>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-lg pt-0.5 text-left">
                {t.heroTitle} — {t.heroSubtitle}
              </p>
            </div>
          )}

          {/* Action Row (1 primary CTA + 1 quiet secondary action) */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onDriverClick}
              className="inline-flex items-center gap-2 min-h-[46px] px-6 py-3 rounded-xl bg-[#b91c1c] text-white text-sm font-semibold hover:bg-[#991b1b] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
            >
              <span>{isApprovedDriver ? t.publishRideTitle : t.becomeDriver}</span>
              <ArrowRight
                className={`w-4 h-4 ${isArabic ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={onMapClick}
              className="min-h-[46px] px-5 py-3 rounded-xl bg-white/10 border border-white/25 text-white text-sm font-semibold hover:bg-white/20 transition-colors backdrop-blur-sm whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
            >
              {t.navMap}
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Quiet Moroccan Fact Strip (No fake counts, no pills, live admin pricing) */}
      <div className="relative z-10 px-6 sm:px-10 lg:px-12 pb-6 sm:pb-7">
        <div className="pt-5 border-t border-white/15 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
          <div className="space-y-0.5">
            <div dir="rtl" lang="ar" className={`font-arabic text-xs font-semibold text-neutral-300 ${alignClass}`}>
              الدار البيضاء – الرباط · 88 km
            </div>
            <div dir="ltr" className={`text-sm sm:text-base font-bold text-white tabular-nums font-display ${alignClass}`}>
              {casaRabatPrice} DH / place · {pricingConfig.intercityRatePerKm.toFixed(2)} DH/km
            </div>
          </div>

          <div className="space-y-0.5">
            <div dir="rtl" lang="ar" className={`font-arabic text-xs font-semibold text-neutral-300 ${alignClass}`}>
              تنقل يومي · عمل وجامعة
            </div>
            <div dir="ltr" className={`text-sm sm:text-base font-bold text-white tabular-nums font-display ${alignClass}`}>
              {pricingConfig.dailyRatePerKm.toFixed(2)} DH/km · min {pricingConfig.minFareDh} DH
            </div>
          </div>

          <div className="space-y-0.5">
            <div dir="rtl" lang="ar" className={`font-arabic text-xs font-semibold text-emerald-300 ${alignClass}`}>
              سائقون موثّقون
            </div>
            <div dir="rtl" lang="ar" className={`font-arabic text-sm sm:text-base font-bold text-white ${alignClass}`}>
              رخصة السياقة · البطاقة الرمادية · التأمين
            </div>
          </div>
        </div>
      </div>

      {/* Subtle Moroccan red-to-emerald bottom framing hairline */}
      <div
        aria-hidden="true"
        className="h-[3px] w-full bg-gradient-to-r from-[#b91c1c] via-[#dc2626]/70 to-[#047857]"
      />
    </section>
  );
};
