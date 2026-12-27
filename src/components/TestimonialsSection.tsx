import React from 'react';
import { Quote, Star } from 'lucide-react';
import { AppLanguage } from '../types/m3ana';
import { Translations } from '../i18n/translations';
import { COMMUNITY_TESTIMONIALS } from '../data/testimonials';

interface Props {
  lang: AppLanguage;
  t: Translations;
}

export const TestimonialsSection: React.FC<Props> = ({ lang, t }) => {
  return (
    <section
      aria-labelledby="testimonials-heading"
      className="space-y-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2
            id="testimonials-heading"
            className="text-lg sm:text-xl font-bold text-neutral-900 font-display"
          >
            {t.testimonialsTitle}
          </h2>
          <p className="text-xs sm:text-sm text-neutral-600 max-w-2xl">
            {t.testimonialsSubtitle}
          </p>
        </div>
        <span className="text-[11px] text-neutral-500 max-w-sm">
          {t.testimonialsDisclaimer}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {COMMUNITY_TESTIMONIALS.map((item) => (
          <article
            key={item.id}
            className="bg-white border border-neutral-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-0.5" aria-label={`${item.rating} sur 5`}>
                  {Array.from({ length: item.rating }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="w-3.5 h-3.5 fill-amber-400 text-amber-400"
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <Quote className="w-4 h-4 text-neutral-300" aria-hidden="true" />
              </div>

              <p className="text-sm text-neutral-700 leading-relaxed">
                « {item.quote[lang]} »
              </p>
            </div>

            <div className="pt-3 border-t border-neutral-100 flex items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-bold text-neutral-900">{item.author[lang]}</div>
                <div className="text-neutral-500">{item.roleLabel[lang]}</div>
              </div>
              <span
                className={`font-semibold text-end ${
                  item.tripType === 'daily' ? 'text-[#047857]' : 'text-[#b91c1c]'
                }`}
              >
                {item.routeLabel[lang]}
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
