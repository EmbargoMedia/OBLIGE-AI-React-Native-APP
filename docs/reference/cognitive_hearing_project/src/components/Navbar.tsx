import React, { useState } from 'react';
import { 
  FileText, 
  Volume2, 
  Clock, 
  BarChart3, 
  MapPin, 
  Share2, 
  Activity,
  Globe,
  ChevronDown
} from 'lucide-react';
import { Language } from '../types';
import { getT } from '../utils/localize';

interface NavbarProps {
  currentStep: number;
  onSelectStep: (step: number) => void;
  isConsentGiven: boolean;
  selectedLanguage: Language;
  onSetLanguage: (lang: Language) => void;
  onResetToKorean: () => void;
}

export const LANGUAGE_LABELS: Record<Language, { nativeName: string; flag: string }> = {
  ko: { nativeName: '한국어', flag: '🇰🇷' },
  en: { nativeName: 'English', flag: '🇺🇸' },
  ja: { nativeName: '日本語', flag: '🇯🇵' },
  zh: { nativeName: '中文', flag: '🇨🇳' },
  th: { nativeName: 'ไทย', flag: '🇹🇭' },
  hi: { nativeName: 'हिन्दी', flag: '🇮🇳' },
  it: { nativeName: 'Italiano', flag: '🇮🇹' },
  fr: { nativeName: 'Français', flag: '🇫🇷' },
};

export const LANGUAGE_KEYS: Language[] = ['ko', 'en', 'ja', 'zh', 'th', 'hi', 'it', 'fr'];

const STEP_ICONS = [
  FileText,
  Activity,
  Volume2,
  Clock,
  BarChart3,
  MapPin,
  Share2,
];

export const Navbar: React.FC<NavbarProps> = ({
  currentStep,
  onSelectStep,
  isConsentGiven,
  selectedLanguage,
  onSetLanguage,
  onResetToKorean,
}) => {
  const [showLangDropdown, setShowLangDropdown] = useState(false);
  const currentLangInfo = LANGUAGE_LABELS[selectedLanguage] || LANGUAGE_LABELS.ko;
  const t = getT(selectedLanguage);

  // Cycle to next language in order: ko -> en -> ja -> zh -> th -> hi -> it -> fr -> ko
  const handleNextLanguageCycle = () => {
    const curIdx = LANGUAGE_KEYS.indexOf(selectedLanguage);
    const nextIdx = (curIdx + 1) % LANGUAGE_KEYS.length;
    const nextLang = LANGUAGE_KEYS[nextIdx];
    onSetLanguage(nextLang);
  };

  return (
    <header className="sticky top-0 z-40 bg-zinc-950/95 backdrop-blur-md border-b border-zinc-800 shadow-md print:hidden">
      <div className="max-w-7xl mx-auto px-2 sm:px-4">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2">
          {/* Brand Logo & Name: Navigates to Step 0 while keeping selected language */}
          <button 
            type="button"
            onClick={onResetToKorean}
            className="flex items-center gap-2 cursor-pointer shrink-0 text-left group p-1 rounded-xl hover:bg-zinc-900 transition"
            title={t.meta.title}
          >
            <div
              data-no-translate="true"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-purple-600 flex items-center justify-center text-white shadow-md shadow-purple-600/30 group-hover:bg-purple-500 transition"
            >
              <span className="font-black text-base sm:text-lg tracking-tighter">O</span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span
                  data-no-translate="true"
                  className="font-black text-sm sm:text-base tracking-tight text-white group-hover:text-purple-400 transition-colors"
                >
                  OBLIGE AI
                </span>
                <span className="text-[10px] font-bold bg-purple-900/60 text-purple-300 px-1.5 py-0.2 rounded-md border border-purple-700/50 hidden md:inline-block">
                  {t.nav.brandSub}
                </span>
              </div>
              <p className="text-[9px] text-zinc-400 font-medium hidden lg:block leading-none">
                {t.nav.brandTagline}
              </p>
            </div>
          </button>

          {/* All 7 steps fit at once, always clickable, active highlighted in purple with step number, previous steps show purple checkmark badge, future steps show number */}
          <nav className="flex items-center justify-center gap-1.5 sm:gap-2 flex-1 max-w-4xl px-1 overflow-x-auto overflow-y-hidden scrollbar-none py-1">
            {t.stepTitles.map((title, index) => {
              const stepId = index + 1;
              const isActive = currentStep === stepId;
              const isPast = currentStep > stepId;

              return (
                <button
                  key={stepId}
                  type="button"
                  onClick={() => onSelectStep(stepId)}
                  className={`flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap cursor-pointer select-none shrink-0 ${
                    isActive
                      ? 'bg-purple-600 hover:bg-purple-500 text-white font-black shadow-lg shadow-purple-600/40 ring-1 ring-purple-400/50'
                      : isPast
                      ? 'bg-zinc-900/90 hover:bg-zinc-800 text-zinc-100 hover:text-white border border-zinc-800/80 hover:border-zinc-700'
                      : 'bg-zinc-900/50 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-800/50 hover:border-zinc-700'
                  }`}
                  title={`${stepId} ${title}`}
                >
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                      isActive
                        ? 'bg-white text-purple-700 shadow-xs'
                        : isPast
                        ? 'bg-purple-900/80 text-purple-300 border border-purple-700/60'
                        : 'bg-zinc-800 text-zinc-400 border border-zinc-700/60'
                    }`}
                  >
                    {isPast ? '✓' : stepId}
                  </span>
                  <span>{title}</span>
                </button>
              );
            })}
          </nav>

          {/* Language Selector: Clicking button switches to next language; arrow opens full menu */}
          <div className="relative shrink-0">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleNextLanguageCycle}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-xs transition cursor-pointer"
                title={t.nav.cycleTitle}
              >
                <span className="text-xs sm:text-sm">{currentLangInfo.flag}</span>
                <span className="font-bold">{t.langNames[selectedLanguage]}</span>
                <Globe className="w-3 h-3 text-purple-200" />
              </button>

              <button
                type="button"
                onClick={() => setShowLangDropdown(!showLangDropdown)}
                className="p-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 transition cursor-pointer"
                title={t.nav.listTitle}
              >
                <ChevronDown className={`w-3.5 h-3.5 transform transition-transform ${showLangDropdown ? 'rotate-180' : ''}`} />
              </button>
            </div>

            {/* Language Dropdown Menu */}
            {showLangDropdown && (
              <div className="absolute right-0 mt-2 w-48 bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-800 py-1.5 z-50 animate-fade-in text-white">
                <div className="px-3 py-1 text-[11px] font-bold text-zinc-400 border-b border-zinc-800">
                  {t.nav.selectLanguage}
                </div>
                {LANGUAGE_KEYS.map((langKey) => {
                  const info = LANGUAGE_LABELS[langKey];
                  const isCur = selectedLanguage === langKey;
                  return (
                    <button
                      key={langKey}
                      type="button"
                      onClick={() => {
                        onSetLanguage(langKey);
                        setShowLangDropdown(false);
                      }}
                      className={`w-full px-3 py-2 text-left text-xs font-bold flex items-center justify-between transition cursor-pointer ${
                        isCur ? 'bg-purple-600 text-white font-black' : 'hover:bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span data-no-translate="true">{info.flag}</span>
                        <span>{t.langNames[langKey]}</span>
                      </div>
                      <span
                        data-no-translate="true"
                        className="text-[10px] text-zinc-400 uppercase"
                      >
                        {langKey}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
