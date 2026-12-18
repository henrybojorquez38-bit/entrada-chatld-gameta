import { TranslationKey } from '../i18n/translations';

export type FramePermissionKey =
  | 'microphone'
  | 'camera'
  | 'display-capture'
  | 'geolocation'
  | 'bluetooth'
  | 'clipboard-read'
  | 'serial'
  | 'usb';

export interface PermissionSpec {
  id: FramePermissionKey;
  titleKey: TranslationKey;
  descKey: TranslationKey;
  apiSurface: string;
  queryName?: PermissionName;
}

export const FRAME_PERMISSIONS: PermissionSpec[] = [
  {
    id: 'microphone',
    titleKey: 'perm.micTitle',
    descKey: 'perm.micDesc',
    apiSurface: 'navigator.mediaDevices.getUserMedia({ audio: true })',
    queryName: 'microphone' as PermissionName,
  },
  {
    id: 'camera',
    titleKey: 'perm.camTitle',
    descKey: 'perm.camDesc',
    apiSurface: 'navigator.mediaDevices.getUserMedia({ video: true })',
    queryName: 'camera' as PermissionName,
  },
  {
    id: 'display-capture',
    titleKey: 'perm.displayTitle',
    descKey: 'perm.displayDesc',
    apiSurface: 'navigator.mediaDevices.getDisplayMedia({ video: true })',
  },
  {
    id: 'geolocation',
    titleKey: 'perm.geoTitle',
    descKey: 'perm.geoDesc',
    apiSurface: 'navigator.geolocation.getCurrentPosition()',
    queryName: 'geolocation' as PermissionName,
  },
  {
    id: 'bluetooth',
    titleKey: 'perm.btTitle',
    descKey: 'perm.btDesc',
    apiSurface: 'navigator.bluetooth.requestDevice()',
  },
  {
    id: 'clipboard-read',
    titleKey: 'perm.clipTitle',
    descKey: 'perm.clipDesc',
    apiSurface: 'navigator.clipboard.readText() / writeText()',
    queryName: 'clipboard-read' as PermissionName,
  },
  {
    id: 'serial',
    titleKey: 'perm.serialTitle',
    descKey: 'perm.serialDesc',
    apiSurface: 'navigator.serial.requestPort()',
  },
  {
    id: 'usb',
    titleKey: 'perm.usbTitle',
    descKey: 'perm.usbDesc',
    apiSurface: 'navigator.usb.requestDevice({ filters: [] })',
  },
];

export function checkApiSupport(id: FramePermissionKey): boolean {
  if (typeof navigator === 'undefined') return false;
  switch (id) {
    case 'microphone':
    case 'camera':
      return Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function');
    case 'display-capture':
      return Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function');
    case 'geolocation':
      return Boolean('geolocation' in navigator);
    case 'bluetooth':
      return Boolean('bluetooth' in navigator);
    case 'clipboard-read':
      return Boolean(navigator.clipboard && typeof navigator.clipboard.readText === 'function');
    case 'serial':
      return Boolean('serial' in navigator);
    case 'usb':
      return Boolean('usb' in navigator);
    default:
      return false;
  }
}
