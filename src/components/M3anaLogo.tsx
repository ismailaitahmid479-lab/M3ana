import React, { useState } from 'react';

const USER_LOGO_SRC = '/assets/aistudio/file_00000000e2509243822e93a18d65638f_4cf6a893.png';

interface Props {
  /** 'compact' for top navbar & modals, 'lockup' for hero & footer */
  variant?: 'compact' | 'lockup';
  theme?: 'light' | 'dark';
}

/**
 * Displays the user's exact attached M3ana RGBA PNG logo (1774x887, 2:1 ratio)
 * with guaranteed contrast: direct on dark surfaces, or framed inside a sleek
 * dark obsidian rounded badge on light backgrounds.
 */
export const M3anaLogo: React.FC<Props> = ({
  variant = 'compact',
  theme = 'light',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <span
        dir="ltr"
        className={`inline-flex items-center font-extrabold italic tracking-tight font-display whitespace-nowrap shrink-0 ${
          variant === 'lockup' ? 'text-4xl' : 'text-xl'
        }`}
      >
        <span className={theme === 'dark' ? 'text-white' : 'text-neutral-900'}>M</span>
        <span className="text-[#ef4444]">3</span>
        <span className={theme === 'dark' ? 'text-white' : 'text-neutral-900'}>ana</span>
      </span>
    );
  }

  if (variant === 'lockup') {
    return (
      <div
        dir="ltr"
        className={`inline-flex items-center select-none ${
          theme === 'light' ? 'bg-[#111618] px-5 py-3 rounded-2xl' : ''
        }`}
      >
        <img
          src={USER_LOGO_SRC}
          alt="M3ana Covoiturage Maroc"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-[240px] sm:w-[310px] h-auto aspect-[2/1] object-contain"
        />
      </div>
    );
  }

  return (
    <span
      dir="ltr"
      className={`inline-flex items-center justify-center shrink-0 whitespace-nowrap ${
        theme === 'light'
          ? 'bg-[#111618] px-2.5 py-1 rounded-xl shadow-xs'
          : ''
      }`}
    >
      <img
        src={USER_LOGO_SRC}
        alt="M3ana"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="h-8 sm:h-9 w-auto aspect-[2/1] object-contain"
      />
    </span>
  );
};
