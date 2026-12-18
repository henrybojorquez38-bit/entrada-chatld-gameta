import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Mic,
  Camera,
  Monitor,
  MapPin,
  Bluetooth,
  Clipboard,
  Cable,
  Usb,
  Copy,
  Check,
  Square,
  Play,
} from 'lucide-react';
import {
  FRAME_PERMISSIONS,
  FramePermissionKey,
  checkApiSupport,
} from '../data/permissionsModel';
import { TranslationKey } from '../i18n/translations';
import { useI18n } from '../i18n/I18nContext';

interface PermissionRuntimeState {
  browserQueryState: PermissionState | 'unsupported';
  apiAvailable: boolean;
  status: 'idle' | 'active' | 'granted' | 'error';
  detailKey?: TranslationKey;
  detail?: string;
}

const ICON_MAP: Record<FramePermissionKey, React.ComponentType<{ className?: string }>> = {
  microphone: Mic,
  camera: Camera,
  'display-capture': Monitor,
  geolocation: MapPin,
  bluetooth: Bluetooth,
  'clipboard-read': Clipboard,
  serial: Cable,
  usb: Usb,
};

export function DevicePermissionsView() {
  const { t } = useI18n();
  const [runtime, setRuntime] = useState<Record<FramePermissionKey, PermissionRuntimeState>>(() => {
    const initial = {} as Record<FramePermissionKey, PermissionRuntimeState>;
    for (const perm of FRAME_PERMISSIONS) {
      const isAvailable = checkApiSupport(perm.id);
      initial[perm.id] = {
        browserQueryState: 'unsupported',
        apiAvailable: isAvailable,
        status: 'idle',
        detailKey: isAvailable ? 'perm.apiAvailable' : 'perm.apiUnavailable',
      };
    }
    return initial;
  });

  const [micLevel, setMicLevel] = useState(0);
  const [clipboardSample, setClipboardSample] = useState(() => t('perm.clipSampleDefault'));
  const [manifestCopied, setManifestCopied] = useState(false);

  const micStreamRef = useRef<MediaStream | null>(null);
  const micRafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const cameraStreamRef = useRef<MediaStream | null>(null);
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);

  const displayStreamRef = useRef<MediaStream | null>(null);
  const displayVideoRef = useRef<HTMLVideoElement | null>(null);

  const refreshPermissionQueries = useCallback(async () => {
    if (!('permissions' in navigator) || typeof navigator.permissions.query !== 'function') {
      return;
    }
    for (const spec of FRAME_PERMISSIONS) {
      if (!spec.queryName) continue;
      try {
        const result = await navigator.permissions.query({ name: spec.queryName });
        setRuntime((prev) => ({
          ...prev,
          [spec.id]: {
            ...prev[spec.id],
            browserQueryState: result.state,
          },
        }));
      } catch {
        // Some browsers do not support querying specific permission names
      }
    }
  }, []);

  const stopMic = useCallback(() => {
    if (micRafRef.current !== null) {
      cancelAnimationFrame(micRafRef.current);
      micRafRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    setMicLevel(0);
    setRuntime((prev) => ({
      ...prev,
      microphone: {
        ...prev.microphone,
        status: 'idle',
        detailKey: 'perm.stoppedMic',
        detail: undefined,
      },
    }));
  }, []);

  const stopCamera = useCallback(() => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((t) => t.stop());
      cameraStreamRef.current = null;
    }
    if (cameraVideoRef.current) {
      cameraVideoRef.current.srcObject = null;
    }
    setRuntime((prev) => ({
      ...prev,
      camera: {
        ...prev.camera,
        status: 'idle',
        detailKey: 'perm.stoppedCam',
        detail: undefined,
      },
    }));
  }, []);

  const stopDisplay = useCallback(() => {
    if (displayStreamRef.current) {
      displayStreamRef.current.getTracks().forEach((t) => t.stop());
      displayStreamRef.current = null;
    }
    if (displayVideoRef.current) {
      displayVideoRef.current.srcObject = null;
    }
    setRuntime((prev) => ({
      ...prev,
      'display-capture': {
        ...prev['display-capture'],
        status: 'idle',
        detailKey: 'perm.stoppedDisplay',
        detail: undefined,
      },
    }));
  }, []);

  useEffect(() => {
    return () => {
      stopMic();
      stopCamera();
      stopDisplay();
    };
  }, [stopMic, stopCamera, stopDisplay]);

  const updatePerm = (
    id: FramePermissionKey,
    patch: Partial<PermissionRuntimeState>,
  ) => {
    setRuntime((prev) => ({
      ...prev,
      [id]: { ...prev[id], ...patch },
    }));
  };

  const handleTestPermission = async (id: FramePermissionKey) => {
    try {
      switch (id) {
        case 'microphone': {
          if (micStreamRef.current) {
            stopMic();
            return;
          }
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          micStreamRef.current = stream;
          const track = stream.getAudioTracks()[0];
          const ctx = new AudioContext();
          audioCtxRef.current = ctx;
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);

          const tick = () => {
            analyser.getByteTimeDomainData(data);
            let sum = 0;
            for (let i = 0; i < data.length; i++) {
              const v = (data[i] - 128) / 128;
              sum += v * v;
            }
            const rms = Math.sqrt(sum / data.length);
            setMicLevel(Math.min(100, Math.round(rms * 240)));
            micRafRef.current = requestAnimationFrame(tick);
          };
          tick();
          updatePerm('microphone', {
            status: 'active',
            detailKey: undefined,
            detail: `${t('perm.streamAudio')} ${track?.label || t('perm.defaultMic')}`,
          });
          break;
        }
        case 'camera': {
          if (cameraStreamRef.current) {
            stopCamera();
            return;
          }
          const stream = await navigator.mediaDevices.getUserMedia({ video: true });
          cameraStreamRef.current = stream;
          const track = stream.getVideoTracks()[0];
          if (cameraVideoRef.current) {
            cameraVideoRef.current.srcObject = stream;
          }
          updatePerm('camera', {
            status: 'active',
            detailKey: undefined,
            detail: `${t('perm.streamVideo')} ${track?.label || t('perm.defaultCam')}`,
          });
          break;
        }
        case 'display-capture': {
          if (displayStreamRef.current) {
            stopDisplay();
            return;
          }
          const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
          displayStreamRef.current = stream;
          const track = stream.getVideoTracks()[0];
          track.addEventListener('ended', () => {
            stopDisplay();
          });
          if (displayVideoRef.current) {
            displayVideoRef.current.srcObject = stream;
          }
          updatePerm('display-capture', {
            status: 'active',
            detailKey: undefined,
            detail: `${t('perm.capturingSurface')} ${track?.label || t('perm.displaySurface')}`,
          });
          break;
        }
        case 'geolocation': {
          if (!('geolocation' in navigator)) {
            throw new Error(t('perm.geoNotSupported'));
          }
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const { latitude, longitude, accuracy } = pos.coords;
              updatePerm('geolocation', {
                status: 'granted',
                detailKey: undefined,
                detail: `Lat ${latitude.toFixed(5)}, Lng ${longitude.toFixed(5)} (±${Math.round(accuracy)}m)`,
              });
              refreshPermissionQueries();
            },
            (err) => {
              updatePerm('geolocation', {
                status: 'error',
                detailKey: undefined,
                detail: err.message || t('perm.geoDenied'),
              });
            },
            { enableHighAccuracy: true, timeout: 8000 },
          );
          return;
        }
        case 'bluetooth': {
          const nav = navigator as Navigator & {
            bluetooth?: { requestDevice: (opts: { acceptAllDevices: boolean }) => Promise<{ name?: string; id: string }> };
          };
          if (!nav.bluetooth) {
            throw new Error(t('perm.btUnavailable'));
          }
          const device = await nav.bluetooth.requestDevice({ acceptAllDevices: true });
          updatePerm('bluetooth', {
            status: 'granted',
            detailKey: undefined,
            detail: `${t('perm.selectedDevice')} ${device.name || t('perm.unnamedBle')} (${device.id})`,
          });
          break;
        }
        case 'clipboard-read': {
          if (!navigator.clipboard) {
            throw new Error(t('perm.clipUnavailable'));
          }
          await navigator.clipboard.writeText(clipboardSample);
          const readBack = await navigator.clipboard.readText();
          updatePerm('clipboard-read', {
            status: 'granted',
            detailKey: undefined,
            detail: `${t('perm.clipVerifiedPrefix')} (${readBack.length} ${t('perm.clipCharsLabel')}): "${readBack.slice(0, 48)}"`,
          });
          break;
        }
        case 'serial': {
          const nav = navigator as Navigator & {
            serial?: {
              requestPort: () => Promise<{
                getInfo: () => { usbVendorId?: number; usbProductId?: number };
              }>;
            };
          };
          if (!nav.serial) {
            throw new Error(t('perm.serialUnavailable'));
          }
          const port = await nav.serial.requestPort();
          const info = port.getInfo();
          updatePerm('serial', {
            status: 'granted',
            detailKey: undefined,
            detail: `${t('perm.portSelected')} (VID: ${info.usbVendorId ?? 'n/a'}, PID: ${info.usbProductId ?? 'n/a'})`,
          });
          break;
        }
        case 'usb': {
          const nav = navigator as Navigator & {
            usb?: {
              requestDevice: (opts: { filters: unknown[] }) => Promise<{
                productName?: string;
                vendorId: number;
                productId: number;
              }>;
            };
          };
          if (!nav.usb) {
            throw new Error(t('perm.usbUnavailable'));
          }
          const device = await nav.usb.requestDevice({ filters: [] });
          updatePerm('usb', {
            status: 'granted',
            detailKey: undefined,
            detail: `${t('perm.usbDeviceLabel')} ${device.productName || t('perm.unknownDevice')} (0x${device.vendorId.toString(16)}:0x${device.productId.toString(16)})`,
          });
          break;
        }
      }
      refreshPermissionQueries();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      updatePerm(id, {
        status: 'error',
        detailKey: undefined,
        detail: msg,
      });
    }
  };

  const manifestSnippet = JSON.stringify(
    {
      name: 'Entrada ChaTLD · Mobile Store',
      requestFramePermissions: [],
      onDemandCapabilities: FRAME_PERMISSIONS.map((p) => p.id),
    },
    null,
    2,
  );

  const copyManifest = async () => {
    try {
      await navigator.clipboard.writeText(manifestSnippet);
      setManifestCopied(true);
      setTimeout(() => setManifestCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const activeCount = Object.values(runtime).filter(
    (r) => r.status === 'active' || r.status === 'granted',
  ).length;

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <section className="chatld-aura-card rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <span>{t('perm.manifestMetaLabel')}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {FRAME_PERMISSIONS.length} {t('perm.declaredCount')}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {activeCount} {t('perm.verifiedCount')}
            </span>
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            {t('perm.title')}
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            {t('perm.subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={refreshPermissionQueries}
          className="neon-blue-btn px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t('perm.refresh')}
        </button>
      </section>

      {/* Permissions Table & Live Controls */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {FRAME_PERMISSIONS.map((spec) => {
          const state = runtime[spec.id];
          const Icon = ICON_MAP[spec.id];
          const isStreaming = state.status === 'active';

          return (
            <div
              key={spec.id}
              className="chatld-aura-card rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-slate-100 text-slate-700">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{t(spec.titleKey)}</h3>
                      <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                        <span className="font-mono">{spec.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {state.apiAvailable ? t('perm.apiPresent') : t('perm.unavailable')}
                        </span>
                        {state.browserQueryState !== 'unsupported' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              {state.browserQueryState === 'granted'
                                ? t('perm.stateGranted')
                                : state.browserQueryState === 'denied'
                                ? t('perm.stateDenied')
                                : state.browserQueryState === 'prompt'
                                ? t('perm.statePrompt')
                                : t('perm.stateUnsupported')}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleTestPermission(spec.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                      isStreaming
                        ? 'bg-red-600 text-white hover:bg-red-700 border border-red-300 shadow-[0_0_12px_rgba(220,38,38,0.45)]'
                        : 'neon-blue-btn'
                    }`}
                  >
                    {isStreaming ? (
                      <>
                        <Square className="w-3 h-3" />
                        <span>{t('perm.stop')}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3" />
                        <span>{t('perm.test')}</span>
                      </>
                    )}
                  </button>
                </div>

                <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                  {t(spec.descKey)}
                </p>

                {spec.id === 'clipboard-read' && (
                  <div className="mt-3">
                    <input
                      type="text"
                      value={clipboardSample}
                      onChange={(e) => setClipboardSample(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                      aria-label={t('aria.clipPayload')}
                    />
                  </div>
                )}

                {spec.id === 'microphone' && isStreaming && (
                  <div className="mt-3 space-y-1">
                    <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                      <span>{t('perm.liveRms')}</span>
                      <span className="font-mono">{micLevel}%</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 transition-transform duration-75 origin-left"
                        style={{ transform: `scaleX(${Math.max(0.02, micLevel / 100)})` }}
                      />
                    </div>
                  </div>
                )}

                {spec.id === 'camera' && (
                  <video
                    ref={cameraVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`mt-3 w-full h-40 object-cover rounded-lg bg-slate-900 border border-slate-200 ${
                      isStreaming ? 'block' : 'hidden'
                    }`}
                  />
                )}

                {spec.id === 'display-capture' && (
                  <video
                    ref={displayVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`mt-3 w-full h-40 object-contain rounded-lg bg-slate-900 border border-slate-200 ${
                      isStreaming ? 'block' : 'hidden'
                    }`}
                  />
                )}
              </div>

              <div className="pt-3 border-t border-slate-400/60 flex items-center justify-between gap-3 text-xs">
                {(() => {
                  const displayDetail = state.detailKey
                    ? t(state.detailKey)
                    : state.detail || (state.apiAvailable ? t('perm.apiAvailable') : t('perm.apiUnavailable'));
                  return (
                    <span
                      className={`font-mono truncate ${
                        state.status === 'error'
                          ? 'text-red-700'
                          : state.status === 'active' || state.status === 'granted'
                          ? 'text-emerald-700'
                          : 'text-slate-500'
                      }`}
                      title={displayDetail}
                    >
                      {displayDetail}
                    </span>
                  );
                })()}
              </div>
            </div>
          );
        })}
      </section>

      {/* Manifest JSON Inspector */}
      <section className="chatld-aura-card rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-400/70 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              {t('perm.manifestTitle')}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('perm.manifestSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={copyManifest}
            className="neon-blue-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            {manifestCopied ? (
              <>
                <Check className="w-3.5 h-3.5 text-white" />
                <span>{t('perm.copiedJson')}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>{t('perm.copyJson')}</span>
              </>
            )}
          </button>
        </div>
        <pre className="p-5 bg-slate-950 text-slate-100 text-xs font-mono leading-relaxed overflow-x-auto">
          <code>{manifestSnippet}</code>
        </pre>
      </section>
    </div>
  );
}
