import { useState } from 'react';
import { Copy, Check, Code2 } from 'lucide-react';
import { EXAMPLE_JAVA_SECTIONS } from '../data/tdlibModel';
import { useI18n } from '../i18n/I18nContext';

export function JavaSourceView() {
  const { t } = useI18n();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  return (
    <div className="space-y-6">
      <div className="chatld-aura-card rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <span>org.drinkless.tdlib.example.Example</span>
            <span aria-hidden="true">·</span>
            <span>{t('source.licenseLabel')}</span>
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            {t('source.title')}
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            {t('source.subtitle')}
          </p>
        </div>
        <div className="inline-flex items-center gap-2 text-xs font-mono text-slate-600 bg-slate-50 border border-slate-400/70 rounded-lg px-3 py-2">
          <Code2 className="w-4 h-4 text-slate-500" />
          <span>{t('source.coreSections')}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5">
        {EXAMPLE_JAVA_SECTIONS.map((section, index) => (
          <article
            key={section.id}
            className="chatld-aura-card rounded-xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-400/70 flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                  <span className="tabular-nums font-medium">
                    0{index + 1}.
                  </span>
                  <span>{t('source.sectionBlockLabel')} {section.lineRange}</span>
                </div>
                <h3 className="text-base font-semibold text-slate-900">{t(section.titleKey)}</h3>
                <p className="text-sm text-slate-600 mt-1">{t(section.summaryKey)}</p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(section.id, section.code)}
                className="neon-blue-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedId === section.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-white" />
                    <span>{t('source.copied')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{t('source.copySnippet')}</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-5 bg-slate-950 text-slate-100 text-xs font-mono leading-relaxed overflow-x-auto">
              <code>{section.code}</code>
            </pre>
          </article>
        ))}
      </div>
    </div>
  );
}
