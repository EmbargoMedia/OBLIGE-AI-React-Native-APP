import React from 'react';
import { Globe, ArrowRight, Check, Sparkles, ShieldCheck } from 'lucide-react';
import { Language } from '../types';
import { getT } from '../utils/localize';

interface Step0Props {
  selectedLanguage: Language;
  onSelectLanguage: (lang: Language) => void;
  onNext: () => void;
}

export const LANGUAGES_ORDERED: { id: Language; nativeName: string; flag: string; greeting: string }[] = [
  { id: 'ko', nativeName: '한국어', flag: '🇰🇷', greeting: '청각 & 인지 웰니스 검진' },
  { id: 'en', nativeName: 'English', flag: '🇺🇸', greeting: 'Hearing & Cognitive Screening' },
  { id: 'ja', nativeName: '日本語', flag: '🇯🇵', greeting: '聴覚・認知機能スクリーニング' },
  { id: 'zh', nativeName: '中文', flag: '🇨🇳', greeting: '听力与认知健康筛查' },
  { id: 'th', nativeName: 'ไทย', flag: '🇹🇭', greeting: 'การคัดกรองการได้ยินและการรับรู้' },
  { id: 'hi', nativeName: 'हिन्दी', flag: '🇮🇳', greeting: 'श्रवण और संज्ञानात्मक देखभाल' },
  { id: 'it', nativeName: 'Italiano', flag: '🇮🇹', greeting: 'Screening Uditivo e Cognitivo' },
  { id: 'fr', nativeName: 'Français', flag: '🇫🇷', greeting: 'Dépistage Auditif et Cognitif' },
];

export const Step0LanguageSelection: React.FC<Step0Props> = ({
  selectedLanguage,
  onSelectLanguage,
  onNext,
}) => {
  const t = getT(selectedLanguage);
  const isKo = selectedLanguage === 'ko';

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 animate-fade-in py-4 relative z-10">
      {/* Language Selection Glassmorphism Card */}
      <div className="bg-[#0b0c14]/90 rounded-3xl p-6 sm:p-8 border border-zinc-800/90 shadow-2xl backdrop-blur-xl space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-800/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-950/80 border border-purple-700/40 text-purple-300 flex items-center justify-center font-bold">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white">
                {t.banners.step0Title}
              </h2>
              <p className="text-xs text-zinc-400 font-medium">
                {t.banners.step0Sub}
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold text-amber-300/80 px-2.5 py-1 rounded-full bg-amber-950/30 border border-amber-800/40 hidden sm:inline-block">
            {t.step0.languagesBadge}
          </span>
        </div>

        {/* Platform Introduction Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-purple-950/30 via-zinc-900/60 to-zinc-950/80 border border-purple-800/40 p-5 sm:p-6 backdrop-blur-md space-y-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-900/60 border border-purple-600/40 text-[10px] font-black tracking-widest text-purple-200 uppercase">
              <Sparkles className="w-3 h-3 text-amber-300" />
              <span>{t.step0.heroTag}</span>
            </span>
          </div>

          <div className="space-y-1">
            <h1 className="text-lg sm:text-xl md:text-2xl font-black text-white tracking-tight leading-snug">
              {t.step0.heroTitle}
            </h1>
            <p className="text-xs sm:text-sm font-bold text-purple-300/90 tracking-wide">
              {t.step0.heroSubtitle}
            </p>
          </div>

          <p className="text-xs sm:text-sm text-zinc-300 font-medium leading-relaxed max-w-3xl pt-2 border-t border-purple-900/30">
            {t.step0.heroDesc}
          </p>
        </div>

        {/* 8 Languages Grid (Strictly localized to selectedLanguage) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {LANGUAGES_ORDERED.map((lang, index) => {
            const isSelected = selectedLanguage === lang.id;
            return (
              <button
                key={lang.id}
                type="button"
                onClick={() => {
                  onSelectLanguage(lang.id);
                }}
                className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between group cursor-pointer ${
                  isSelected
                    ? 'border-purple-500 bg-purple-950/50 shadow-lg shadow-purple-950/50 ring-1 ring-purple-500/40'
                    : 'border-zinc-800/80 bg-zinc-900/50 hover:border-zinc-700 hover:bg-zinc-800/50'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <span data-no-translate="true" className="text-2xl sm:text-3xl drop-shadow-sm">
                    {lang.flag}
                  </span>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm sm:text-base font-black text-white group-hover:text-purple-300 transition-colors">
                        {index + 1}. {t.langNames[lang.id]}
                      </span>
                      <span
                        data-no-translate="true"
                        className="text-[10px] text-zinc-400 font-bold uppercase px-1.5 py-0.5 rounded bg-zinc-800/80"
                      >
                        {lang.id}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 font-medium mt-0.5">
                      {t.meta.title}
                    </p>
                  </div>
                </div>

                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center border transition ${
                    isSelected
                      ? 'bg-purple-600 border-purple-400 text-white shadow-md shadow-purple-600/50'
                      : 'border-zinc-700 text-transparent group-hover:border-zinc-500'
                  }`}
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Start Button (Purple with Gold Glow) */}
        <div className="pt-4 border-t border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <ShieldCheck className="w-4 h-4 text-purple-400" />
            <span>{t.step0.platformLabel}</span>
          </div>

          <button
            type="button"
            onClick={onNext}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-linear-to-r from-purple-700 via-purple-600 to-indigo-600 hover:from-purple-600 hover:to-indigo-500 text-white font-black text-sm rounded-2xl shadow-xl shadow-purple-950/60 border border-purple-400/30 transition active:scale-[0.99] cursor-pointer"
          >
            <span>{t.buttons.start}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
