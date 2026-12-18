import { useState, useMemo } from 'react';
import { Globe, Search, X, Check } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { WORLD_LANGUAGES, getLocalizedLanguageName } from '../i18n/translations';

const POPULAR_CODES = ['es', 'en', 'pt', 'fr', 'de', 'it', 'ja', 'ko', 'zh', 'ar', 'ru', 'hi'];

export function LanguageSwitcherButton() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const { lang, setLang, currentLanguage, t } = useI18n();

  const filteredLanguages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return WORLD_LANGUAGES;
    return WORLD_LANGUAGES.filter((item) => {
      const localized = getLocalizedLanguageName(item.code, lang).toLowerCase();
      return (
        item.nativeName.toLowerCase().includes(q) ||
        item.englishName.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        localized.includes(q)
      );
    });
  }, [query, lang]);

  const selectLanguage = (code: string) => {
    setLang(code);
    setOpen(false);
    setQuery('');
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="neon-blue-btn inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        aria-label={t('header.languageButton')}
      >
        <Globe className="w-3.5 h-3.5 shrink-0" />
        <span>
          {currentLanguage.code.toUpperCase()} · {currentLanguage.nativeName}
        </span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="language-modal-title"
          onClick={() => setOpen(false)}
        >
          <div
            className="chatld-aura-card w-full max-w-2xl rounded-xl overflow-hidden text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-400/70 flex items-start justify-between gap-4">
              <div>
                <h2 id="language-modal-title" className="text-lg font-semibold text-slate-900">
                  {t('langModal.title')}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">{t('langModal.subtitle')}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="neon-blue-chrome-btn p-2 rounded-lg cursor-pointer"
                aria-label={t('langModal.close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search Input */}
            <div className="p-4 border-b border-slate-400/60 bg-slate-50/70">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('langModal.searchPlaceholder')}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-400/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              {!query.trim() && (
                <div className="mt-3">
                  <div className="text-xs font-medium text-slate-500 mb-2">
                    {t('langModal.popular')}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {POPULAR_CODES.map((code) => {
                      const item = WORLD_LANGUAGES.find((l) => l.code === code);
                      if (!item) return null;
                      const isActive = lang === item.code;
                      return (
                        <button
                          key={item.code}
                          type="button"
                          onClick={() => selectLanguage(item.code)}
                          className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isActive
                              ? 'neon-blue-btn font-semibold'
                              : 'neon-blue-chrome-btn font-medium'
                          }`}
                        >
                          {item.nativeName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* All World Languages Grid */}
            <div className="p-4 max-h-[360px] overflow-y-auto">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2.5">
                <span>{t('langModal.allLanguages')}</span>
                <span className="tabular-nums font-mono">{filteredLanguages.length}</span>
              </div>

              {filteredLanguages.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  {t('langModal.noResults')}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {filteredLanguages.map((item) => {
                    const isActive = lang === item.code;
                    const localized = getLocalizedLanguageName(item.code, lang);
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => selectLanguage(item.code)}
                        className={`text-left px-3 py-2.5 rounded-lg border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                          isActive
                            ? 'neon-blue-btn'
                            : 'bg-white border-slate-400/70 hover:border-sky-400 hover:bg-sky-50/60 text-slate-900'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">{item.nativeName}</div>
                          <div
                            className={`text-[11px] truncate ${
                              isActive ? 'text-sky-100' : 'text-slate-500'
                            }`}
                          >
                            {localized} · {item.code.toUpperCase()}
                          </div>
                        </div>
                        {isActive && <Check className="w-4 h-4 shrink-0 text-white" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-slate-400/70 bg-slate-50/80 flex items-center justify-between text-xs text-slate-600">
              <span>
                {t('langModal.active')}: <strong>{currentLanguage.nativeName}</strong> (
                {currentLanguage.code})
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="neon-blue-chrome-btn px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer"
              >
                {t('langModal.close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
