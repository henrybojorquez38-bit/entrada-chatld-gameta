/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Component, useState, useEffect, type ErrorInfo, type ReactNode } from 'react';
import { Terminal, ShieldCheck, Code2, Menu, X, MessageSquare } from 'lucide-react';
import {
  AuthorizationStateType,
  getLocalizedChats,
  INITIAL_ME_USER,
  TdChat,
  TdCommandLog,
} from './data/tdlibModel';
import { TdlibConsoleView } from './components/TdlibConsoleView';
import { DevicePermissionsView } from './components/DevicePermissionsView';
import { JavaSourceView } from './components/JavaSourceView';
import { PortalGatewaySection } from './components/PortalGatewaySection';
import { LanguageSwitcherButton } from './components/LanguageSelectorModal';
import { useI18n } from './i18n/I18nContext';

type ActiveSection = 'tdlib' | 'permissions' | 'source';

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error handled gracefully by fallback UI
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen telegram-app-backdrop flex items-center justify-center p-6">
          <div className="chatld-aura-card rounded-xl p-6 max-w-md w-full text-center space-y-3">
            <h1 className="text-lg font-bold text-slate-900">Entrada ChaTLD · Mobile Store</h1>
            <p className="text-sm text-slate-600">
              Ocurrió un problema inesperado al mostrar la vista. Puedes recargar para continuar.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="neon-blue-btn px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer"
            >
              Recargar aplicación
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const CHATLD_LOGO_SRC = '/assets/aistudio/Logo_chaTLD_0d1cf5a2.webp';
export const BAR_AURA_SRC =
  '/assets/aistudio/Meta_AI_873855912_1112132338234729_382496162423599838_n_20261123_020141_635abfb8.webp';

function BarAuraBackdrop({ horizontal = false }: { horizontal?: boolean }) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#041024]"
    >
      {!failed ? (
        <img
          src={BAR_AURA_SRC}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover ${
            horizontal ? 'object-center' : 'object-center'
          }`}
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-[#041024] via-[#092754] to-[#040d1d]" />
      )}
      <div
        className={
          horizontal
            ? 'absolute inset-0 bg-gradient-to-r from-[#040d1d]/70 via-[#061833]/55 to-[#040d1d]/70'
            : 'absolute inset-0 bg-gradient-to-b from-[#040d1d]/55 via-[#061833]/50 to-[#040d1d]/75'
        }
      />
    </div>
  );
}

export function ChaTldLogoImage({
  className,
  fallbackCompact = false,
}: {
  className?: string;
  fallbackCompact?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`bg-[#07111e] text-white flex items-center justify-center border border-sky-400/30 ${className ?? ''}`}
      >
        <div className="flex items-center gap-1.5 font-display font-bold tracking-tight">
          <MessageSquare className="w-4 h-4 text-sky-400" />
          {!fallbackCompact && <span className="text-sm">ChaTLD</span>}
        </div>
      </div>
    );
  }

  return (
    <img
      src={CHATLD_LOGO_SRC}
      alt="Logo principal ChaTLD"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export default function App() {
  const { t } = useI18n();
  const [activeSection, setActiveSection] = useState<ActiveSection>('tdlib');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [authState, setAuthState] = useState<AuthorizationStateType>('AuthorizationStateReady');
  const [chats, setChats] = useState<TdChat[]>(() => getLocalizedChats(t));
  const [logs, setLogs] = useState<TdCommandLog[]>([
    {
      id: 'init-1',
      timestamp: '17:52:04',
      command: 'Client.create(new UpdateHandler())',
      handler: 'AuthorizationRequestHandler',
      payload: t('log.init'),
      status: 'ok',
    },
  ]);

  useEffect(() => {
    setChats(getLocalizedChats(t));
    setLogs((prev) =>
      prev.map((l) => (l.id === 'init-1' ? { ...l, payload: t('log.init') } : l)),
    );
  }, [t]);

  const appendLog = (entry: Omit<TdCommandLog, 'id' | 'timestamp'>) => {
    const now = new Date().toTimeString().slice(0, 8);
    setLogs((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: now,
        ...entry,
      },
      ...prev.slice(0, 49),
    ]);
  };

  const navItems: {
    id: ActiveSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'tdlib', label: t('nav.tdlib'), icon: Terminal },
    { id: 'permissions', label: t('nav.permissions'), icon: ShieldCheck },
    { id: 'source', label: t('nav.source'), icon: Code2 },
  ];

  const sectionTitle =
    activeSection === 'tdlib'
      ? t('section.tdlib')
      : activeSection === 'permissions'
      ? t('section.permissions')
      : t('section.source');

  return (
    <AppErrorBoundary>
      <div className="min-h-screen telegram-app-backdrop text-slate-900 flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col relative overflow-hidden border-r border-slate-400/80 text-white shrink-0">
          <BarAuraBackdrop />

          <div className="relative z-10 flex flex-col flex-1">
            <div className="h-16 px-5 border-b border-slate-400/60 flex items-center gap-3">
              <ChaTldLogoImage
                className="w-9 h-9 rounded-lg object-cover bg-[#060d18] border border-slate-300/70 shrink-0"
                fallbackCompact
              />
              <span className="font-display text-lg font-bold tracking-wide text-white whitespace-nowrap">
                ChaTLD
              </span>
            </div>

            {/* Featured Main Logo Card */}
            <div className="p-3 border-b border-slate-400/60">
              <div className="rounded-lg overflow-hidden border border-slate-300/70 bg-[#060d18] shadow-[0_0_16px_rgba(56,189,248,0.28)]">
                <ChaTldLogoImage className="w-full aspect-video object-cover block" />
              </div>
              <div className="mt-2 px-1 flex items-center justify-between text-xs text-sky-100/90 gap-2">
                <span className="truncate">{t('sidebar.subtitle')}</span>
                <span className="font-mono shrink-0">ChaTLD</span>
              </div>
            </div>

          <nav className="flex-1 p-3 space-y-1.5" aria-label={t('aria.workspaceSections')}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'neon-blue-btn'
                      : 'text-sky-100/90 bg-slate-900/40 hover:bg-[#009dff]/25 hover:text-white border border-slate-400/50 hover:border-sky-300/70'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-sky-300'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-400/60 text-xs text-sky-100/85 space-y-1">
            <div className="font-medium text-white">
              {INITIAL_ME_USER.firstName} {INITIAL_ME_USER.lastName}
            </div>
            <div className="font-mono tabular-nums text-sky-200">ID {INITIAL_ME_USER.id}</div>
            <div>{t('sidebar.permissionsActive')}</div>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] overflow-hidden border-r border-slate-400/80 text-white flex flex-col z-10">
            <BarAuraBackdrop />
            <div className="relative z-10 flex flex-col flex-1">
              <div className="h-16 px-5 border-b border-slate-400/60 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <ChaTldLogoImage
                    className="w-8 h-8 rounded-lg object-cover bg-[#060d18] border border-slate-300/70"
                    fallbackCompact
                  />
                  <span className="font-display text-base font-bold text-white tracking-wide">
                    ChaTLD
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="p-2 text-sky-100 hover:text-white"
                  aria-label={t('aria.closeNav')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-3 border-b border-slate-400/60">
                <div className="rounded-lg overflow-hidden border border-slate-300/70 bg-[#060d18]">
                  <ChaTldLogoImage className="w-full aspect-video object-cover block" />
                </div>
              </div>
              <nav className="p-3 space-y-1.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveSection(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                        isActive
                          ? 'neon-blue-btn'
                          : 'text-sky-100/90 bg-slate-900/40 hover:bg-[#009dff]/25 hover:text-white border border-slate-400/50'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 relative overflow-hidden border-b border-slate-400/80 px-5 lg:px-8 flex items-center justify-between gap-8 shrink-0 text-white">
          <BarAuraBackdrop horizontal />

          <div className="relative z-10 flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-2 text-sky-100 hover:text-white"
              aria-label={t('aria.openNav')}
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-sky-100/90 truncate tracking-wide">
              <span className="font-semibold text-white">ChaTLD</span>
              <span className="mx-2 text-slate-300" aria-hidden="true">/</span>
              <span>{sectionTitle}</span>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2.5 shrink-0">
            <LanguageSwitcherButton />
            <button
              type="button"
              onClick={() =>
                setActiveSection(activeSection === 'permissions' ? 'tdlib' : 'permissions')
              }
              className="neon-blue-btn px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              {activeSection === 'permissions'
                ? t('header.openConsole')
                : t('header.testPermissions')}
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 lg:p-8 max-w-[1200px] w-full mx-auto">
          <PortalGatewaySection />

          {activeSection === 'tdlib' && (
            <TdlibConsoleView
              authState={authState}
              setAuthState={setAuthState}
              chats={chats}
              setChats={setChats}
              me={INITIAL_ME_USER}
              logs={logs}
              onAppendLog={appendLog}
            />
          )}
          {activeSection === 'permissions' && <DevicePermissionsView />}
          {activeSection === 'source' && <JavaSourceView />}
        </main>
      </div>
    </div>
    </AppErrorBoundary>
  );
}
