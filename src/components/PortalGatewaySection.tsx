import { ExternalLink, Laptop, Bot, Compass } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { TranslationKey } from '../i18n/translations';

interface GatewayLink {
  id: string;
  name: string;
  url: string;
  descKey: TranslationKey;
  highlight?: boolean;
}

const GATEWAY_LINKS: GatewayLink[] = [
  {
    id: 'sistemobile',
    name: 'Sistemobile',
    url: 'https://sistemobile.ai.studio',
    descKey: 'portal.sistemobileDesc',
  },
  {
    id: 'msndigital',
    name: 'MSNdigital',
    url: 'https://msn-digital.ai.studio',
    descKey: 'portal.msndigitalDesc',
  },
  {
    id: 'wwsmobile',
    name: 'WWsmobile',
    url: 'https://wwsmobile.ai.studio',
    descKey: 'portal.wwsmobileDesc',
  },
  {
    id: 'chatlds-ai-rbot',
    name: 'ChaTLDS AI rBot',
    url: 'https://chatlds-ai-rbot.ai.studio',
    descKey: 'portal.rbotDesc',
    highlight: true,
  },
];

export function PortalGatewaySection() {
  const { t } = useI18n();

  return (
    <section
      aria-labelledby="portal-gateway-title"
      className="chatld-aura-card rounded-xl p-5 mb-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-400/70">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <Compass className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span>{t('portal.kicker')}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
              <Laptop className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span>Estudio GAMETA/Aeropuerto</span>
            </span>
          </div>
          <h1
            id="portal-gateway-title"
            className="text-xl font-bold tracking-tight text-slate-900"
          >
            {t('portal.title')}
          </h1>
          <p className="text-sm text-slate-600 mt-1 leading-relaxed">
            {t('portal.description')}
          </p>
          </div>
        </div>

      {/* Real External Ecosystem Links */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4">
        {GATEWAY_LINKS.map((item) => (
          <a
            key={item.id}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${item.name} · ${t('portal.openExternal')}`}
            className={`group rounded-lg p-3.5 border transition-colors flex flex-col justify-between gap-2.5 ${
              item.highlight
                ? 'neon-blue-btn'
                : 'bg-white/95 border-slate-400/75 text-slate-900 hover:border-sky-500 hover:bg-sky-50/70'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {item.highlight && (
                  <Bot className="w-4 h-4 text-white shrink-0" />
                )}
                <span className="text-sm font-semibold truncate">{item.name}</span>
              </div>
              <ExternalLink
                className={`w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                  item.highlight ? 'text-white/90' : 'text-sky-600'
                }`}
              />
            </div>
            <p
              className={`text-xs leading-snug ${
                item.highlight ? 'text-sky-50' : 'text-slate-600'
              }`}
            >
              {t(item.descKey)}
            </p>
            <div
              className={`text-[11px] font-mono truncate ${
                item.highlight ? 'text-sky-100/90' : 'text-slate-500'
              }`}
            >
              {item.url.replace('https://', '')}
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
