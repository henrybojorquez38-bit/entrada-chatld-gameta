import { useState, useMemo } from 'react';
import {
  Send,
  Terminal,
  KeyRound,
  MessageSquare,
  RotateCcw,
  Plus,
  Search,
  CheckCircle2,
  Lock,
  LogOut,
} from 'lucide-react';
import {
  AUTH_STATE_SPECS,
  AuthorizationStateType,
  TdChat,
  TdCommandLog,
  TdUser,
  sortMainChatList,
} from '../data/tdlibModel';
import { ChaTldLogoImage } from '../App';
import { useI18n } from '../i18n/I18nContext';

type TelegramWallpaper = 'sky' | 'sage' | 'night';

interface TdlibConsoleViewProps {
  authState: AuthorizationStateType;
  setAuthState: (state: AuthorizationStateType) => void;
  chats: TdChat[];
  setChats: React.Dispatch<React.SetStateAction<TdChat[]>>;
  me: TdUser;
  logs: TdCommandLog[];
  onAppendLog: (entry: Omit<TdCommandLog, 'id' | 'timestamp'>) => void;
}

type ChatKindFilter = 'All' | TdChat['kind'];

export function TdlibConsoleView({
  authState,
  setAuthState,
  chats,
  setChats,
  me,
  logs,
  onAppendLog,
}: TdlibConsoleViewProps) {
  const { t } = useI18n();
  const [selectedChatId, setSelectedChatId] = useState<number>(chats[0]?.id ?? 0);
  const [kindFilter, setKindFilter] = useState<ChatKindFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [cliInput, setCliInput] = useState('');
  const [messageDraft, setMessageDraft] = useState('');
  const [includeInlineMarkup, setIncludeInlineMarkup] = useState(true);
  const [wallpaper, setWallpaper] = useState<TelegramWallpaper>('sky');

  // Auth interactive fields
  const [phoneInput, setPhoneInput] = useState(me.phoneNumber);
  const [codeInput, setCodeInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');

  const haveAuthorization = authState === 'AuthorizationStateReady';

  const orderedChats = useMemo(() => {
    const sorted = sortMainChatList(chats);
    return sorted.filter((chat) => {
      const matchesKind = kindFilter === 'All' || chat.kind === kindFilter;
      const matchesSearch =
        !searchQuery.trim() ||
        chat.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(chat.id).includes(searchQuery.trim());
      return matchesKind && matchesSearch;
    });
  }, [chats, kindFilter, searchQuery]);

  const activeChat = useMemo(
    () => chats.find((c) => c.id === selectedChatId) ?? orderedChats[0] ?? null,
    [chats, selectedChatId, orderedChats],
  );

  const currentAuthSpec =
    AUTH_STATE_SPECS.find((s) => s.id === authState) ?? AUTH_STATE_SPECS[0];

  const getChatKindLabel = (kind: TdChat['kind']): string => {
    switch (kind) {
      case 'Private':
        return t('tdlib.kindPrivate');
      case 'BasicGroup':
        return t('tdlib.kindBasicGroup');
      case 'Supergroup':
        return t('tdlib.kindSupergroup');
      case 'SecretChat':
        return t('tdlib.kindSecretChat');
    }
  };

  const handleSendMessage = (chatId: number, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (!haveAuthorization) {
      onAppendLog({
        command: `sm ${chatId} ${trimmed}`,
        handler: 'DefaultHandler',
        payload: t('tdlib.errNotReady'),
        status: 'error',
      });
      return;
    }

    const now = new Date();
    const hhmm = now.toTimeString().slice(0, 5);
    const nextOrder = BigInt(Date.now()) * 10000n;

    const replyMarkup = includeInlineMarkup
      ? [
          [
            { text: 'telegram.org?1', url: 'https://telegram.org?1' },
            { text: 'telegram.org?2', url: 'https://telegram.org?2' },
            { text: 'telegram.org?3', url: 'https://telegram.org?3' },
          ],
          [
            { text: 'telegram.org?1', url: 'https://telegram.org?1' },
            { text: 'telegram.org?2', url: 'https://telegram.org?2' },
            { text: 'telegram.org?3', url: 'https://telegram.org?3' },
          ],
        ]
      : undefined;

    setChats((prev) =>
      prev.map((chat) => {
        if (chat.id !== chatId) return chat;
        return {
          ...chat,
          lastMessage: trimmed,
          lastTimestamp: hhmm,
          positions: chat.positions.map((pos) =>
            pos.list === 'ChatListMain' ? { ...pos, order: nextOrder } : pos,
          ),
          messages: [
            ...chat.messages,
            {
              id: Date.now(),
              sender: `${me.firstName} ${me.lastName}`,
              text: trimmed,
              timestamp: hhmm,
              isOutgoing: true,
              replyMarkup,
            },
          ],
        };
      }),
    );

    onAppendLog({
      command: `sm ${chatId} ${trimmed}`,
      handler: 'UpdateHandler',
      payload: `UpdateChatLastMessage { chatId=${chatId}, order=${nextOrder.toString()}, inlineMarkup=${includeInlineMarkup} }`,
      status: 'ok',
    });
  };

  const handleSimulateNewChat = () => {
    const id = Math.floor(100000000 + Math.random() * 899999999);
    const nextOrder = BigInt(Date.now()) * 10000n;
    const hhmm = new Date().toTimeString().slice(0, 5);
    const newChat: TdChat = {
      id,
      title: `${t('tdlib.newChatTitlePrefix')}${String(id).slice(-4)}`,
      kind: 'Supergroup',
      unreadCount: 1,
      canSendMessages: true,
      positions: [{ list: 'ChatListMain', order: nextOrder, isPinned: false }],
      lastMessage: t('tdlib.newChatLast'),
      lastTimestamp: hhmm,
      messages: [
        {
          id: Date.now(),
          sender: t('tdlib.newChatSender'),
          text: t('tdlib.newChatMsg'),
          timestamp: hhmm,
          isOutgoing: false,
        },
      ],
    };

    setChats((prev) => [newChat, ...prev]);
    setSelectedChatId(id);
    onAppendLog({
      command: 'UpdateNewChat',
      handler: 'UpdateHandler',
      payload: `chats.put(${id}, "${newChat.title}"); setChatPositions(order=${nextOrder.toString()})`,
      status: 'info',
    });
  };

  const runCliCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const parts = trimmed.split(' ');
    const cmd = parts[0];

    if (cmd === 'lo') {
      setAuthState('AuthorizationStateLoggingOut');
      onAppendLog({
        command: trimmed,
        handler: 'AuthorizationRequestHandler',
        payload: 'haveAuthorization = false; client.send(new TdApi.LogOut())',
        status: 'info',
      });
      setCliInput('');
      return;
    }

    if (cmd === 'q') {
      setAuthState('AuthorizationStateClosing');
      onAppendLog({
        command: trimmed,
        handler: 'AuthorizationRequestHandler',
        payload: 'needQuit = true; client.send(new TdApi.Close())',
        status: 'info',
      });
      setCliInput('');
      return;
    }

    if (!haveAuthorization) {
      onAppendLog({
        command: trimmed,
        handler: 'DefaultHandler',
        payload: `${t('tdlib.errBlockedPrefix')} ${currentAuthSpec.label}. ${t('tdlib.errBlockedMiddle')} "${cmd}".`,
        status: 'error',
      });
      return;
    }

    switch (cmd) {
      case 'gcs': {
        const limit = parts[1] ? Math.max(1, parseInt(parts[1], 10) || 20) : 20;
        const listed = orderedChats.slice(0, limit);
        const summary = listed.map((c) => `${c.id}: ${c.title}`).join(' | ');
        onAppendLog({
          command: trimmed,
          handler: 'DefaultHandler',
          payload: `${t('tdlib.gcsPrefix')} ${Math.min(limit, listed.length)} ${t('tdlib.gcsMiddle')} ${orderedChats.length}: ${summary}`,
          status: 'ok',
        });
        break;
      }
      case 'gc': {
        const targetId = Number(parts[1]);
        const found = chats.find((c) => c.id === targetId);
        if (!found) {
          onAppendLog({
            command: trimmed,
            handler: 'DefaultHandler',
            payload: `${t('tdlib.errNotFoundPrefix')} ${parts[1] ?? ''} ${t('tdlib.errNotFoundSuffix')}`,
            status: 'error',
          });
        } else {
          setSelectedChatId(found.id);
          onAppendLog({
            command: trimmed,
            handler: 'DefaultHandler',
            payload: `TdApi.Chat { id=${found.id}, title="${found.title}", kind=${getChatKindLabel(found.kind)}, unread=${found.unreadCount} }`,
            status: 'ok',
          });
        }
        break;
      }
      case 'me': {
        onAppendLog({
          command: trimmed,
          handler: 'DefaultHandler',
          payload: `TdApi.User { id=${me.id}, firstName="${me.firstName}", lastName="${me.lastName}", username="@${me.username}", status=${me.status} }`,
          status: 'ok',
        });
        break;
      }
      case 'sm': {
        const firstSpace = trimmed.indexOf(' ');
        const rest = firstSpace > -1 ? trimmed.slice(firstSpace + 1).trim() : '';
        const secondSpace = rest.indexOf(' ');
        if (secondSpace === -1) {
          onAppendLog({
            command: trimmed,
            handler: 'DefaultHandler',
            payload: t('tdlib.errSmArgs'),
            status: 'error',
          });
        } else {
          const targetId = Number(rest.slice(0, secondSpace));
          const msg = rest.slice(secondSpace + 1);
          const exists = chats.some((c) => c.id === targetId);
          if (!exists) {
            onAppendLog({
              command: trimmed,
              handler: 'DefaultHandler',
              payload: `${t('tdlib.errChatMissingPrefix')} ${targetId} ${t('tdlib.errChatMissingSuffix')}`,
              status: 'error',
            });
          } else {
            setSelectedChatId(targetId);
            handleSendMessage(targetId, msg);
          }
        }
        break;
      }
      default:
        onAppendLog({
          command: trimmed,
          handler: 'DefaultHandler',
          payload: `${t('tdlib.errUnsupported')} ${trimmed}. ${t('tdlib.supportedList')}`,
          status: 'error',
        });
    }
    setCliInput('');
  };

  const advanceAuthStep = () => {
    const transitions: Record<AuthorizationStateType, AuthorizationStateType> = {
      AuthorizationStateWaitTdlibParameters: 'AuthorizationStateWaitPhoneNumber',
      AuthorizationStateWaitPhoneNumber: 'AuthorizationStateWaitCode',
      AuthorizationStateWaitOtherDeviceConfirmation: 'AuthorizationStateReady',
      AuthorizationStateWaitEmailAddress: 'AuthorizationStateWaitEmailCode',
      AuthorizationStateWaitEmailCode: 'AuthorizationStateWaitCode',
      AuthorizationStateWaitCode: 'AuthorizationStateWaitPassword',
      AuthorizationStateWaitRegistration: 'AuthorizationStateReady',
      AuthorizationStateWaitPassword: 'AuthorizationStateReady',
      AuthorizationStateReady: 'AuthorizationStateReady',
      AuthorizationStateLoggingOut: 'AuthorizationStateClosed',
      AuthorizationStateClosing: 'AuthorizationStateClosed',
      AuthorizationStateClosed: 'AuthorizationStateWaitTdlibParameters',
    };
    const next = transitions[authState];
    setAuthState(next);
    onAppendLog({
      command: `onAuthorizationStateUpdated -> ${next}`,
      handler: 'AuthorizationRequestHandler',
      payload: AUTH_STATE_SPECS.find((s) => s.id === next)?.tdApiCall ?? next,
      status: next === 'AuthorizationStateReady' ? 'ok' : 'info',
    });
  };

  return (
    <div className="space-y-6">
      {/* Authorization State Machine Strip */}
      <section className="chatld-aura-card rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-400/70">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <span>{t('tdlib.authMachine')}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{me.phoneNumber}</span>
              <span aria-hidden="true">·</span>
              <span>{t('tdlib.apiPending')}</span>
            </div>
            <h2 className="text-lg font-semibold text-slate-900">
              {currentAuthSpec.label}
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              {t(currentAuthSpec.descKey)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!haveAuthorization ? (
              <>
                <button
                  type="button"
                  onClick={advanceAuthStep}
                  className="neon-blue-btn px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t('tdlib.advanceState')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthState('AuthorizationStateReady');
                    onAppendLog({
                      command: t('tdlib.fastForwardCmd'),
                      handler: 'AuthorizationRequestHandler',
                      payload: 'haveAuthorization = true; gotAuthorization.signal();',
                      status: 'ok',
                    });
                  }}
                  className="neon-blue-chrome-btn px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t('tdlib.authorizeSession')}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => runCliCommand('lo')}
                className="neon-blue-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t('tdlib.logOut')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setAuthState('AuthorizationStateWaitTdlibParameters');
                onAppendLog({
                  command: 'Client.create(new UpdateHandler())',
                  handler: 'AuthorizationRequestHandler',
                  payload: t('tdlib.resetPayload'),
                  status: 'info',
                });
              }}
              className="neon-blue-chrome-btn inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('tdlib.reset')}</span>
            </button>
          </div>
        </div>

        {/* Interactive State Selector Bar */}
        <div className="pt-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
            {AUTH_STATE_SPECS.map((spec) => {
              const isActive = spec.id === authState;
              return (
                <button
                  key={spec.id}
                  type="button"
                  onClick={() => setAuthState(spec.id)}
                  className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                    isActive
                      ? 'neon-blue-btn font-semibold'
                      : 'bg-white border-slate-400/75 text-slate-700 hover:border-sky-400 hover:text-sky-700'
                  }`}
                >
                  <div className="truncate">{spec.label}</div>
                </button>
              );
            })}
          </div>

          {/* Contextual Prompt Input based on current AuthorizationState */}
          {!haveAuthorization && (
            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-end gap-3">
              {authState === 'AuthorizationStateWaitPhoneNumber' && (
                <label className="flex-1 min-w-[220px]">
                  <span className="block text-xs font-medium text-slate-600 mb-1">
                    {t('tdlib.promptPhone')}
                  </span>
                  <input
                    type="text"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder={t('tdlib.promptPhonePlaceholder')}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </label>
              )}
              {authState === 'AuthorizationStateWaitEmailAddress' && (
                <label className="flex-1 min-w-[220px]">
                  <span className="block text-xs font-medium text-slate-600 mb-1">
                    {t('tdlib.promptEmail')}
                  </span>
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder={t('tdlib.promptEmailPlaceholder')}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </label>
              )}
              {(authState === 'AuthorizationStateWaitCode' ||
                authState === 'AuthorizationStateWaitEmailCode') && (
                <label className="flex-1 min-w-[220px]">
                  <span className="block text-xs font-medium text-slate-600 mb-1">
                    {authState === 'AuthorizationStateWaitEmailCode'
                      ? t('tdlib.promptEmailCode')
                      : t('tdlib.promptCode')}
                  </span>
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    placeholder={t('tdlib.promptCodePlaceholder')}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </label>
              )}
              {authState === 'AuthorizationStateWaitPassword' && (
                <label className="flex-1 min-w-[220px]">
                  <span className="block text-xs font-medium text-slate-600 mb-1">
                    {t('tdlib.promptPassword')}
                  </span>
                  <input
                    type="password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder={t('tdlib.promptPasswordPlaceholder')}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </label>
              )}
              {authState === 'AuthorizationStateWaitOtherDeviceConfirmation' && (
                <div className="flex-1 min-w-[220px] text-xs font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5">
                  tg://login?token=tdlib_qr_session_849c8de3
                </div>
              )}
              <div className="text-xs font-mono text-slate-500 py-2">
                {currentAuthSpec.tdApiCall}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Split: OrderedChat List + Active Chat / Message Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: OrderedChat List */}
        <section className="lg:col-span-5 chatld-aura-card rounded-xl flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-400/70 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {t('tdlib.orderedChatList')}
                </h3>
                <p className="text-xs text-slate-500 tabular-nums">
                  {orderedChats.length} {t('tdlib.knownChatsSorted')}
                </p>
              </div>
              <button
                type="button"
                onClick={handleSimulateNewChat}
                className="neon-blue-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('tdlib.updateNewChat')}</span>
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('tdlib.filterPlaceholder')}
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-400/75 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-200/70 border border-slate-400/60 rounded-lg overflow-x-auto">
              {(['All', 'Private', 'BasicGroup', 'Supergroup', 'SecretChat'] as ChatKindFilter[]).map(
                (kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setKindFilter(kind)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      kindFilter === kind
                        ? 'neon-blue-btn font-semibold'
                        : 'text-slate-700 hover:text-sky-700'
                    }`}
                  >
                      {kind === 'All' ? t('tdlib.filterAll') : getChatKindLabel(kind)}
                  </button>
                ),
              )}
            </div>
          </div>

          <div className="divide-y divide-slate-400/60 flex-1 overflow-y-auto max-h-[420px]">
            {orderedChats.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                {t('tdlib.noChatsMatch')}
              </div>
            ) : (
              orderedChats.map((chat) => {
                const isSelected = activeChat?.id === chat.id;
                const mainPos = chat.positions.find((p) => p.list === 'ChatListMain');
                return (
                  <button
                    key={chat.id}
                    type="button"
                    onClick={() => setSelectedChatId(chat.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                      isSelected ? 'bg-sky-50/90' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {chat.title}
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums shrink-0">
                        {chat.lastTimestamp}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                      <span>{getChatKindLabel(chat.kind)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{chat.id}</span>
                      {mainPos?.isPinned && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-sky-700 font-medium">{t('tdlib.pinned')}</span>
                        </>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-1.5 truncate">{chat.lastMessage}</p>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Right: Active Chat Conversation & SendMessage Composer */}
        <section className="lg:col-span-7 chatld-aura-card rounded-xl flex flex-col overflow-hidden">
          {activeChat ? (
            <>
              <div className="px-5 py-4 border-b border-slate-400/70 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono tabular-nums">chatId: {activeChat.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{getChatKindLabel(activeChat.kind)}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {haveAuthorization ? (
                        <span className="text-emerald-700 font-medium">{t('tdlib.ready')}</span>
                      ) : (
                        <span className="text-amber-700 font-medium">
                          {t('tdlib.locked')} ({currentAuthSpec.label})
                        </span>
                      )}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                    {activeChat.title}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div
                    className="flex items-center gap-1 p-1 bg-slate-200/70 border border-slate-400/60 rounded-lg"
                    role="group"
                    aria-label={t('aria.themeSelector')}
                  >
                    {(
                      [
                        { id: 'sky', label: t('tdlib.themeSky') },
                        { id: 'sage', label: t('tdlib.themeSage') },
                        { id: 'night', label: t('tdlib.themeNight') },
                      ] as { id: TelegramWallpaper; label: string }[]
                    ).map((theme) => (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => setWallpaper(theme.id)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          wallpaper === theme.id
                            ? 'neon-blue-btn font-semibold'
                            : 'text-slate-700 hover:text-sky-700'
                        }`}
                      >
                        {theme.label}
                      </button>
                    ))}
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={includeInlineMarkup}
                      onChange={(e) => setIncludeInlineMarkup(e.target.checked)}
                      className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                    />
                    <span>{t('tdlib.inlineKeyboard')}</span>
                  </label>
                </div>
              </div>

              <div
                className={`flex-1 p-5 space-y-4 overflow-y-auto max-h-[380px] ${
                  wallpaper === 'night'
                    ? 'telegram-chat-night'
                    : wallpaper === 'sage'
                    ? 'telegram-chat-sage'
                    : 'telegram-chat-sky'
                }`}
              >
                {/* ChaTLD Session Header Banner */}
                <div
                  className={`mx-auto max-w-md rounded-xl px-4 py-2.5 flex items-center gap-3 border ${
                    wallpaper === 'night'
                      ? 'bg-[#0c1a2d]/90 border-sky-400/25 text-slate-100'
                      : 'bg-white/90 border-slate-200/80 text-slate-800 shadow-xs'
                  }`}
                >
                  <ChaTldLogoImage
                    className="w-12 h-8 rounded-md object-cover bg-[#060d18] shrink-0"
                    fallbackCompact
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold tracking-tight">
                      {t('tdlib.channelLabel')}
                    </div>
                    <div
                      className={`text-[11px] truncate ${
                        wallpaper === 'night' ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {activeChat.title} · {activeChat.messages.length} {t('tdlib.messagesCount')}
                    </div>
                  </div>
                </div>

                {activeChat.messages.map((msg) => {
                  const isNight = wallpaper === 'night';
                  const bubbleClass = msg.isOutgoing
                    ? isNight
                      ? 'bg-[#2b5278] text-white border-[#356391]'
                      : wallpaper === 'sage'
                      ? 'bg-[#effdde] text-slate-900 border-[#d4ebc0]'
                      : 'bg-sky-600 text-white border-sky-600'
                    : isNight
                    ? 'bg-[#182533] text-slate-100 border-[#243649]'
                    : 'bg-white text-slate-900 border-slate-200/90 shadow-xs';

                  const metaClass = msg.isOutgoing
                    ? isNight
                      ? 'text-sky-200'
                      : wallpaper === 'sage'
                      ? 'text-emerald-800/80'
                      : 'text-sky-100'
                    : isNight
                    ? 'text-slate-400'
                    : 'text-slate-500';

                  const inlineBtnClass =
                    msg.isOutgoing && wallpaper === 'sage'
                      ? 'bg-emerald-900/10 text-emerald-950 border-t border-emerald-900/10'
                      : isNight || msg.isOutgoing
                      ? 'bg-white/15 text-white border-t border-white/20'
                      : 'bg-slate-100 text-slate-700 border-t border-slate-200';

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.isOutgoing ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div className={`max-w-[85%] rounded-xl px-4 py-3 border ${bubbleClass}`}>
                        <div className={`flex items-center gap-2 text-xs mb-1 ${metaClass}`}>
                          <span className="font-medium">{msg.sender}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums font-mono">{msg.timestamp}</span>
                        </div>
                        <p className="text-sm leading-relaxed">{msg.text}</p>

                        {msg.replyMarkup && (
                          <div className="mt-3 pt-2.5 grid grid-cols-3 gap-1.5">
                            {msg.replyMarkup.flat().map((btn, idx) => (
                              <span
                                key={idx}
                                className={`text-center px-2 py-1 rounded text-[11px] font-mono truncate ${inlineBtnClass}`}
                              >
                                {btn.text}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage(activeChat.id, messageDraft);
                  setMessageDraft('');
                }}
                className="p-4 border-t border-slate-400/70 bg-white flex items-center gap-3"
              >
                <input
                  type="text"
                  value={messageDraft}
                  onChange={(e) => setMessageDraft(e.target.value)}
                  placeholder={
                    haveAuthorization
                      ? `${t('tdlib.sendPlaceholder')} ${activeChat.title}...`
                      : t('tdlib.authorizeFirst')
                  }
                  className="flex-1 px-3.5 py-2 text-sm bg-slate-50 border border-slate-400/75 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <button
                  type="submit"
                  disabled={!messageDraft.trim()}
                  className="neon-blue-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold disabled:opacity-40 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{t('tdlib.sendMessage')}</span>
                </button>
              </form>
            </>
          ) : (
            <div className="p-10 text-center text-sm text-slate-500">
              {t('tdlib.selectChat')}
            </div>
          )}
        </section>
      </div>

      {/* Interactive TDLib CLI Command Loop & Handler Log */}
      <section className="chatld-aura-card rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-400/70 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-4 h-4 text-slate-600" />
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {t('tdlib.commandShellTitle')}
              </h3>
              <p className="text-xs text-slate-500">
                {t('tdlib.commandShellSubtitle')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { label: 'gcs 10', cmd: 'gcs 10' },
              { label: 'me', cmd: 'me' },
              {
                label: t('tdlib.presetGcActive'),
                cmd: `gc ${activeChat?.id ?? INITIAL_CHAT_FALLBACK}`,
              },
              {
                label: t('tdlib.presetSmActive'),
                cmd: `sm ${activeChat?.id ?? INITIAL_CHAT_FALLBACK} ${t('tdlib.sampleHello')}`,
              },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => runCliCommand(preset.cmd)}
                className="neon-blue-chrome-btn px-2.5 py-1 text-xs font-mono font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCliCommand(cliInput);
          }}
          className="px-4 py-3 bg-slate-900 text-slate-100 flex items-center gap-3 border-b border-slate-400/60"
        >
          <span className="text-xs font-mono text-sky-400 shrink-0">tdlib&gt;</span>
          <input
            type="text"
            value={cliInput}
            onChange={(e) => setCliInput(e.target.value)}
            placeholder={t('tdlib.cliPlaceholder')}
            className="flex-1 bg-transparent text-sm font-mono text-slate-100 placeholder-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            className="neon-blue-btn px-3.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t('tdlib.run')}
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-400/70 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4 w-24">{t('tdlib.colTime')}</th>
                <th className="py-2.5 px-4 w-44">{t('tdlib.colHandler')}</th>
                <th className="py-2.5 px-4 w-48">{t('tdlib.colCommand')}</th>
                <th className="py-2.5 px-4">{t('tdlib.colResult')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300/80 text-xs">
              {logs.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50/80">
                  <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500 align-top">
                    {entry.timestamp}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-slate-700 align-top">
                    {entry.handler}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-slate-900 align-top">
                    {entry.command}
                  </td>
                  <td
                    className={`py-2.5 px-4 font-mono align-top ${
                      entry.status === 'error'
                        ? 'text-red-700'
                        : entry.status === 'ok'
                        ? 'text-emerald-800'
                        : 'text-slate-600'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {entry.status === 'ok' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                      {entry.status === 'error' && <Lock className="w-3.5 h-3.5 shrink-0" />}
                      {entry.status === 'info' && <KeyRound className="w-3.5 h-3.5 shrink-0" />}
                      <span>{entry.payload}</span>
                    </span>
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-500">
                    <MessageSquare className="w-4 h-4 mx-auto mb-1 text-slate-400" />
                    {t('tdlib.noCommands')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

const INITIAL_CHAT_FALLBACK = -1001849201455;
