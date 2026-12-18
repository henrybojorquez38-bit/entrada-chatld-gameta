import { TranslationKey } from '../i18n/translations';

export type AuthorizationStateType =
  | 'AuthorizationStateWaitTdlibParameters'
  | 'AuthorizationStateWaitPhoneNumber'
  | 'AuthorizationStateWaitOtherDeviceConfirmation'
  | 'AuthorizationStateWaitEmailAddress'
  | 'AuthorizationStateWaitEmailCode'
  | 'AuthorizationStateWaitCode'
  | 'AuthorizationStateWaitRegistration'
  | 'AuthorizationStateWaitPassword'
  | 'AuthorizationStateReady'
  | 'AuthorizationStateLoggingOut'
  | 'AuthorizationStateClosing'
  | 'AuthorizationStateClosed';

export interface TdChatPosition {
  list: 'ChatListMain' | 'ChatListArchive';
  order: bigint;
  isPinned: boolean;
}

export interface TdInlineButton {
  text: string;
  url: string;
}

export interface TdMessage {
  id: number;
  sender: string;
  text: string;
  timestamp: string;
  isOutgoing: boolean;
  replyMarkup?: TdInlineButton[][];
}

export interface TdChat {
  id: number;
  title: string;
  kind: 'Private' | 'BasicGroup' | 'Supergroup' | 'SecretChat';
  unreadCount: number;
  canSendMessages: boolean;
  positions: TdChatPosition[];
  lastMessage: string;
  lastTimestamp: string;
  messages: TdMessage[];
}

export interface TdUser {
  id: number;
  firstName: string;
  lastName: string;
  username: string;
  phoneNumber: string;
  status: 'En línea' | 'Online' | 'Offline' | 'Recently';
}

export interface TdCommandLog {
  id: string;
  timestamp: string;
  command: string;
  handler: 'DefaultHandler' | 'AuthorizationRequestHandler' | 'UpdateHandler';
  payload: string;
  status: 'ok' | 'info' | 'error';
}

export interface AuthStateSpec {
  id: AuthorizationStateType;
  label: string;
  promptLabel: string;
  tdApiCall: string;
  descKey: TranslationKey;
}

export const AUTH_STATE_SPECS: AuthStateSpec[] = [
  {
    id: 'AuthorizationStateWaitTdlibParameters',
    label: 'Esperar parámetros',
    promptLabel: 'Configurar parámetros',
    tdApiCall: 'client.send(new TdApi.SetTdlibParameters(...))',
    descKey: 'auth.waitParamsDesc',
  },
  {
    id: 'AuthorizationStateWaitPhoneNumber',
    label: 'Esperar teléfono',
    promptLabel: 'Número de teléfono',
    tdApiCall: 'client.send(new TdApi.SetAuthenticationPhoneNumber(phoneNumber, null))',
    descKey: 'auth.waitPhoneDesc',
  },
  {
    id: 'AuthorizationStateWaitOtherDeviceConfirmation',
    label: 'Confirmar dispositivo',
    promptLabel: 'Confirmar enlace',
    tdApiCall: '((AuthorizationStateWaitOtherDeviceConfirmation) state).link',
    descKey: 'auth.waitOtherDeviceDesc',
  },
  {
    id: 'AuthorizationStateWaitEmailAddress',
    label: 'Esperar correo',
    promptLabel: 'Correo electrónico',
    tdApiCall: 'client.send(new TdApi.SetAuthenticationEmailAddress(emailAddress))',
    descKey: 'auth.waitEmailDesc',
  },
  {
    id: 'AuthorizationStateWaitEmailCode',
    label: 'Código de correo',
    promptLabel: 'Código de correo',
    tdApiCall: 'client.send(new TdApi.CheckAuthenticationEmailCode(...))',
    descKey: 'auth.waitEmailCodeDesc',
  },
  {
    id: 'AuthorizationStateWaitCode',
    label: 'Código SMS/App',
    promptLabel: 'Código de acceso',
    tdApiCall: 'client.send(new TdApi.CheckAuthenticationCode(code))',
    descKey: 'auth.waitCodeDesc',
  },
  {
    id: 'AuthorizationStateWaitRegistration',
    label: 'Registro',
    promptLabel: 'Nombre y apellido',
    tdApiCall: 'client.send(new TdApi.RegisterUser(firstName, lastName, false))',
    descKey: 'auth.waitRegDesc',
  },
  {
    id: 'AuthorizationStateWaitPassword',
    label: 'Contraseña 2FA',
    promptLabel: 'Contraseña 2FA',
    tdApiCall: 'client.send(new TdApi.CheckAuthenticationPassword(password))',
    descKey: 'auth.waitPasswordDesc',
  },
  {
    id: 'AuthorizationStateReady',
    label: 'Listo',
    promptLabel: 'Sesión activa',
    tdApiCall: 'haveAuthorization = true; gotAuthorization.signal();',
    descKey: 'auth.readyDesc',
  },
  {
    id: 'AuthorizationStateLoggingOut',
    label: 'Cerrando sesión',
    promptLabel: 'Cerrando sesión',
    tdApiCall: 'client.send(new TdApi.LogOut())',
    descKey: 'auth.loggingOutDesc',
  },
  {
    id: 'AuthorizationStateClosing',
    label: 'Cerrando',
    promptLabel: 'Cerrando',
    tdApiCall: 'client.send(new TdApi.Close())',
    descKey: 'auth.closingDesc',
  },
  {
    id: 'AuthorizationStateClosed',
    label: 'Cerrado',
    promptLabel: 'Cerrado',
    tdApiCall: 'Client.create(new UpdateHandler(), null, null)',
    descKey: 'auth.closedDesc',
  },
];

export const INITIAL_ME_USER: TdUser = {
  id: 104829511,
  firstName: 'Henry',
  lastName: 'Bojorquez',
  username: 'henry_tdlib',
  phoneNumber: '+15550194821',
  status: 'En línea',
};

export function getLocalizedChats(t: (key: TranslationKey) => string): TdChat[] {
  return [
    {
      id: -1001849201455,
      title: t('chat.supergroupTitle'),
      kind: 'Supergroup',
      unreadCount: 2,
      canSendMessages: true,
      positions: [{ list: 'ChatListMain', order: 7492018842100001n, isPinned: true }],
      lastMessage: t('chat.supergroupLast'),
      lastTimestamp: '17:52',
      messages: [
        {
          id: 101,
          sender: 'Aliaksei Levin',
          text: t('chat.supergroupMsg1'),
          timestamp: '17:48',
          isOutgoing: false,
        },
        {
          id: 102,
          sender: 'Henry Bojorquez',
          text: t('chat.supergroupMsg2'),
          timestamp: '17:52',
          isOutgoing: true,
        },
      ],
    },
    {
      id: 502918442,
      title: t('chat.privateTitle'),
      kind: 'Private',
      unreadCount: 0,
      canSendMessages: true,
      positions: [{ list: 'ChatListMain', order: 7492018841900200n, isPinned: false }],
      lastMessage: t('chat.privateLast'),
      lastTimestamp: '17:40',
      messages: [
        {
          id: 201,
          sender: 'Puente de Dispositivo',
          text: t('chat.privateMsg1'),
          timestamp: '17:40',
          isOutgoing: false,
        },
      ],
    },
    {
      id: -884120931,
      title: t('chat.basicTitle'),
      kind: 'BasicGroup',
      unreadCount: 1,
      canSendMessages: true,
      positions: [{ list: 'ChatListMain', order: 7492018839400110n, isPinned: false }],
      lastMessage: t('chat.basicLast'),
      lastTimestamp: '16:15',
      messages: [
        {
          id: 301,
          sender: 'Arseny Smirnov',
          text: t('chat.basicMsg1'),
          timestamp: '16:15',
          isOutgoing: false,
        },
      ],
    },
    {
      id: 991204812,
      title: t('chat.secretTitle'),
      kind: 'SecretChat',
      unreadCount: 0,
      canSendMessages: true,
      positions: [{ list: 'ChatListMain', order: 7492018812000045n, isPinned: false }],
      lastMessage: t('chat.secretLast'),
      lastTimestamp: '14:05',
      messages: [
        {
          id: 401,
          sender: 'Nodo de Laboratorio',
          text: t('chat.secretMsg1'),
          timestamp: '14:05',
          isOutgoing: false,
        },
      ],
    },
  ];
}

export function sortMainChatList(chats: TdChat[]): TdChat[] {
  return [...chats]
    .map((chat) => {
      const mainPos = chat.positions.find((p) => p.list === 'ChatListMain');
      return { chat, order: mainPos?.order ?? 0n };
    })
    .filter((entry) => entry.order > 0n)
    .sort((a, b) => {
      if (a.order !== b.order) {
        return a.order < b.order ? 1 : -1;
      }
      if (a.chat.id !== b.chat.id) {
        return a.chat.id < b.chat.id ? 1 : -1;
      }
      return 0;
    })
    .map((entry) => entry.chat);
}

export interface JavaSection {
  id: string;
  titleKey: TranslationKey;
  lineRange: string;
  summaryKey: TranslationKey;
  code: string;
}

export const EXAMPLE_JAVA_SECTIONS: JavaSection[] = [
  {
    id: 'params',
    titleKey: 'source.sec1Title',
    lineRange: '67–148',
    summaryKey: 'source.sec1Desc',
    code: `case TdApi.AuthorizationStateWaitTdlibParameters.CONSTRUCTOR:
    TdApi.SetTdlibParameters request = new TdApi.SetTdlibParameters();
    request.databaseDirectory = "tdlib";
    request.useMessageDatabase = true;
    request.useSecretChats = true;
    request.apiId = 0; // [Pendiente de configurar por la persona usuaria]
    request.apiHash = ""; // [Pendiente de configurar por la persona usuaria]
    request.systemLanguageCode = "es";
    request.deviceModel = "Desktop";
    request.applicationVersion = "1.0";
    client.send(request, new AuthorizationRequestHandler());
    break;`,
  },
  {
    id: 'ordered-chat',
    titleKey: 'source.sec2Title',
    lineRange: '49–65, 250–269',
    summaryKey: 'source.sec2Desc',
    code: `private static void setChatPositions(TdApi.Chat chat, TdApi.ChatPosition[] positions) {
    synchronized (mainChatList) {
        synchronized (chat) {
            for (TdApi.ChatPosition position : chat.positions) {
                if (position.list.getConstructor() == TdApi.ChatListMain.CONSTRUCTOR) {
                    boolean isRemoved = mainChatList.remove(new OrderedChat(chat.id, position));
                    assert isRemoved;
                }
            }
            chat.positions = positions;
            for (TdApi.ChatPosition position : chat.positions) {
                if (position.list.getConstructor() == TdApi.ChatListMain.CONSTRUCTOR) {
                    boolean isAdded = mainChatList.add(new OrderedChat(chat.id, position));
                    assert isAdded;
                }
            }
        }
    }
}`,
  },
  {
    id: 'commands',
    titleKey: 'source.sec3Title',
    lineRange: '165–227',
    summaryKey: 'source.sec3Desc',
    code: `private static void sendMessage(long chatId, String message) {
    TdApi.InlineKeyboardButton[] row = {
        new TdApi.InlineKeyboardButton("https://telegram.org?1", 0, null, new TdApi.InlineKeyboardButtonTypeUrl()),
        new TdApi.InlineKeyboardButton("https://telegram.org?2", 0, null, new TdApi.InlineKeyboardButtonTypeUrl()),
        new TdApi.InlineKeyboardButton("https://telegram.org?3", 0, null, new TdApi.InlineKeyboardButtonTypeUrl())
    };
    TdApi.ReplyMarkup replyMarkup = new TdApi.ReplyMarkupInlineKeyboard(
        new TdApi.InlineKeyboardButton[][]{row, row, row}, false
    );
    TdApi.InputMessageContent content = new TdApi.InputMessageText(
        new TdApi.FormattedText(message, null), null, true
    );
    client.send(new TdApi.SendMessage(chatId, null, null, null, replyMarkup, content), defaultHandler);
}`,
  },
  {
    id: 'updates',
    titleKey: 'source.sec4Title',
    lineRange: '276–334+',
    summaryKey: 'source.sec4Desc',
    code: `case TdApi.UpdateChatLastMessage.CONSTRUCTOR: {
    TdApi.UpdateChatLastMessage updateChat = (TdApi.UpdateChatLastMessage) object;
    TdApi.Chat chat = chats.get(updateChat.chatId);
    if (chat != null) {
        synchronized (chat) {
            chat.lastMessage = updateChat.lastMessage;
            setChatPositions(chat, updateChat.positions);
        }
    }
    break;
}`,
  },
];
