import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import jsQR from 'jsqr';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  QrCode,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  formatEventDate,
  formatEventTime,
  type QrVerificationResult,
} from '../../shared/index.ts';
import { ApiRequestError } from '../api/types.ts';
import { LoadingSpinner } from '../components/LoadingSpinner.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useI18n } from '../i18n/LanguageContext.tsx';

interface ScanHistoryEntry {
  id: string;
  scannedAtIso: string;
  payload: string;
  result: QrVerificationResult;
}

export function AdminScannerPage({
  onNotify,
}: {
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const { api } = useAuth();
  const { lang, t, translateError } = useI18n();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const lastDecodedRef = useRef<{ payload: string; at: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [startingCamera, setStartingCamera] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [autoCheckIn, setAutoCheckIn] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [lastPayload, setLastPayload] = useState('');
  const [result, setResult] = useState<QrVerificationResult | null>(null);
  const [recentScans, setRecentScans] = useState<ScanHistoryEntry[]>([]);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopCamera();
    };
  }, [stopCamera]);

  const runVerification = useCallback(
    async (rawPayload: string, markCheckedIn: boolean) => {
      const clean = rawPayload.trim();
      if (!clean) return;
      if (markCheckedIn) {
        setCheckingIn(true);
      } else {
        setVerifying(true);
      }
      setCameraError(null);
      try {
        const res = await api.verifyEntryQr(clean, markCheckedIn);
        setLastPayload(clean);
        setResult(res);
        setRecentScans((prev) => [
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            scannedAtIso: new Date().toISOString(),
            payload: clean,
            result: res,
          },
          ...prev.slice(0, 14),
        ]);
        if (res.status === 'checked_in') {
          onNotify('success', t.admin.scanner.statusCheckedIn);
        }
      } catch (err) {
        if (err instanceof ApiRequestError) {
          onNotify('error', translateError(err.code, err.message));
        } else {
          onNotify('error', translateError('INTERNAL_ERROR'));
        }
      } finally {
        setVerifying(false);
        setCheckingIn(false);
      }
    },
    [api, onNotify, t.admin.scanner.statusCheckedIn, translateError],
  );

  const scanFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) {
      return;
    }
    if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0 && video.videoHeight > 0) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height);
        if (decoded && decoded.data) {
          const now = Date.now();
          const prev = lastDecodedRef.current;
          if (!prev || prev.payload !== decoded.data || now - prev.at > 2500) {
            lastDecodedRef.current = { payload: decoded.data, at: now };
            setManualInput(decoded.data);
            void runVerification(decoded.data, autoCheckIn);
          }
        }
      }
    }
    rafRef.current = window.requestAnimationFrame(scanFrame);
  }, [autoCheckIn, runVerification]);

  function getMediaErrorName(err: unknown): string {
    if (typeof err === 'object' && err !== null && 'name' in err) {
      return String((err as { name: unknown }).name);
    }
    return '';
  }

  async function acquireCameraStream(): Promise<MediaStream> {
    const attempts: MediaStreamConstraints[] = [
      {
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      },
      { video: true, audio: false },
    ];

    let lastError: unknown = null;
    for (const constraints of attempts) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (!stream) {
          throw new Error('Camera stream unavailable');
        }
        return stream;
      } catch (err) {
        lastError = err;
        const errName = getMediaErrorName(err);
        if (
          errName === 'NotAllowedError' ||
          errName === 'PermissionDeniedError' ||
          errName === 'SecurityError'
        ) {
          throw err;
        }
      }
    }
    throw lastError;
  }

  function resolveCameraErrorMessage(err: unknown): string {
    const errName = getMediaErrorName(err);
    if (
      errName === 'NotAllowedError' ||
      errName === 'PermissionDeniedError' ||
      errName === 'SecurityError'
    ) {
      return t.admin.scanner.cameraPermissionDenied;
    }
    if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
      return t.admin.scanner.cameraNotFound;
    }
    if (errName === 'NotReadableError' || errName === 'TrackStartError') {
      return t.admin.scanner.cameraInUse;
    }
    return t.admin.scanner.cameraUnavailable;
  }

  async function handleStartCamera() {
    if (startingCamera) return;
    setCameraError(null);
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      setCameraError(t.admin.scanner.cameraUnsupported);
      return;
    }
    setStartingCamera(true);
    try {
      const stream = await acquireCameraStream();
      if (!mountedRef.current) {
        for (const track of stream.getTracks()) {
          track.stop();
        }
        return;
      }
      streamRef.current = stream;
      setCameraActive(true);
      const video = videoRef.current;
      if (video) {
        video.muted = true;
        video.playsInline = true;
        video.srcObject = stream;
        await video.play().catch((playErr: unknown) => {
          const name = playErr instanceof Error ? playErr.name : '';
          if (name !== 'AbortError') {
            throw playErr;
          }
        });
      }
      rafRef.current = window.requestAnimationFrame(scanFrame);
    } catch (err) {
      stopCamera();
      setCameraError(resolveCameraErrorMessage(err));
    } finally {
      if (mountedRef.current) {
        setStartingCamera(false);
      }
    }
  }

  async function handleQrImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCameraError(null);
    setUploadingImage(true);

    try {
      const imageUrl = URL.createObjectURL(file);
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image load failed'));
        img.src = imageUrl;
      });
      URL.revokeObjectURL(imageUrl);

      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setCameraError(t.admin.scanner.qrNotDetectedInImage);
        return;
      }
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const decoded = jsQR(imageData.data, imageData.width, imageData.height);
      if (!decoded || !decoded.data) {
        setCameraError(t.admin.scanner.qrNotDetectedInImage);
        return;
      }
      setManualInput(decoded.data);
      await runVerification(decoded.data, autoCheckIn);
    } catch {
      setCameraError(t.admin.scanner.qrNotDetectedInImage);
    } finally {
      if (mountedRef.current) {
        setUploadingImage(false);
      }
    }
  }

  function handleManualSubmit(e: FormEvent) {
    e.preventDefault();
    void runVerification(manualInput, autoCheckIn);
  }

  function getStatusMeta(res: QrVerificationResult) {
    switch (res.status) {
      case 'checked_in':
        return {
          label: t.admin.scanner.statusCheckedIn,
          badgeClass: 'bg-emerald-700 text-white',
          borderClass: 'border-emerald-600 bg-emerald-50/40',
          Icon: CheckCircle2,
        };
      case 'valid':
        return {
          label: t.admin.scanner.statusValid,
          badgeClass: 'bg-blue-700 text-white',
          borderClass: 'border-blue-600 bg-blue-50/40',
          Icon: ShieldCheck,
        };
      case 'already_checked_in':
        return {
          label: t.admin.scanner.statusAlreadyCheckedIn,
          badgeClass: 'bg-amber-600 text-white',
          borderClass: 'border-amber-600 bg-amber-50/40',
          Icon: AlertTriangle,
        };
      case 'cancelled':
        return {
          label: t.admin.scanner.statusCancelled,
          badgeClass: 'bg-red-600 text-white',
          borderClass: 'border-red-600 bg-red-50/40',
          Icon: XCircle,
        };
      default:
        return {
          label: t.admin.scanner.statusInvalid,
          badgeClass: 'bg-red-600 text-white',
          borderClass: 'border-red-600 bg-red-50/40',
          Icon: XCircle,
        };
    }
  }

  const activeMeta = result ? getStatusMeta(result) : null;

  return (
    <main className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-4 sm:space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          {t.admin.scanner.pageTitle}
        </h1>
        <p className="text-xs sm:text-sm text-slate-600">{t.admin.scanner.pageSubtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        <section className="lg:col-span-6 bg-white border border-slate-300 rounded-xl sm:rounded-2xl p-3.5 sm:p-6 space-y-4 sm:space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {!cameraActive ? (
                <button
                  type="button"
                  disabled={startingCamera}
                  onClick={() => void handleStartCamera()}
                  className="min-h-[42px] px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg inline-flex items-center gap-2 cursor-pointer"
                >
                  {startingCamera ? (
                    <LoadingSpinner size="sm" inline tone="light" />
                  ) : (
                    <Camera className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>
                    {startingCamera ? t.admin.scanner.startingCamera : t.admin.scanner.startCamera}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="min-h-[42px] px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg inline-flex items-center gap-2 cursor-pointer"
                >
                  <CameraOff className="w-4 h-4" aria-hidden="true" />
                  <span>{t.admin.scanner.stopCamera}</span>
                </button>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                aria-label={t.admin.scanner.uploadQrImage}
                onChange={(e) => void handleQrImageUpload(e)}
                className="sr-only"
              />
              <button
                type="button"
                disabled={uploadingImage}
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[42px] px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-60 rounded-lg inline-flex items-center gap-2 cursor-pointer"
              >
                {uploadingImage ? (
                  <LoadingSpinner size="sm" inline tone="primary" />
                ) : (
                  <Upload className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{t.admin.scanner.uploadQrImage}</span>
              </button>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoCheckIn}
                onChange={(e) => setAutoCheckIn(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
              />
              <span>{t.admin.scanner.autoCheckInLabel}</span>
            </label>
          </div>

          <div className="relative aspect-[4/3] max-h-[260px] sm:max-h-none bg-slate-950 rounded-xl overflow-hidden flex items-center justify-center border border-slate-800">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`absolute inset-0 w-full h-full object-cover transition-opacity ${
                cameraActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            />
            <canvas ref={canvasRef} className="hidden" />
            {!cameraActive && (
              <div className="relative z-10 text-center px-6 py-8 space-y-2 text-slate-400">
                <QrCode className="w-10 h-10 mx-auto text-slate-500" aria-hidden="true" />
                <p className="text-xs max-w-xs mx-auto">{t.admin.scanner.pageSubtitle}</p>
              </div>
            )}
          </div>

          {cameraError && (
            <p
              role="alert"
              className="text-xs font-medium text-white bg-amber-600 border border-amber-700 rounded-lg px-3.5 py-2.5"
            >
              {cameraError}
            </p>
          )}

          <form onSubmit={handleManualSubmit} className="space-y-2.5 pt-2 border-t border-slate-200">
            <label htmlFor="manual-qr-input" className="block text-xs font-semibold text-slate-700">
              {t.admin.scanner.verifyButton}
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="manual-qr-input"
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder={t.admin.scanner.manualPlaceholder}
                className="flex-1 min-h-[42px] px-3.5 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
              <button
                type="submit"
                disabled={verifying || !manualInput.trim()}
                className="min-h-[42px] px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {verifying && <LoadingSpinner size="sm" inline tone="light" />}
                <span>{verifying ? t.admin.scanner.verifying : t.admin.scanner.verifyButton}</span>
              </button>
            </div>
          </form>
        </section>

        <section className="lg:col-span-6 space-y-4 sm:space-y-6">
          {result && activeMeta && (
            <div
              data-testid="qr-verification-result"
              className={`bg-white border rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-3.5 sm:space-y-4 ${activeMeta.borderClass}`}
            >
              <div className="flex items-center justify-between gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold ${activeMeta.badgeClass}`}
                >
                  <activeMeta.Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{activeMeta.label}</span>
                </span>
                {result.booking && (
                  <span className="font-mono text-xs text-slate-600">
                    PASS-{result.booking.id.slice(-8).toUpperCase()}
                  </span>
                )}
              </div>

              <p className="text-sm font-medium text-slate-900">{result.message}</p>

              {result.booking && (
                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200 text-xs">
                  <div>
                    <div className="text-slate-500">{t.bookings.entryQrAttendee}</div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {result.booking.userName}
                    </div>
                    <div className="text-slate-600">{result.booking.userEmail}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">{t.admin.colEvent}</div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {result.booking.eventTitle}
                    </div>
                    <div className="font-mono text-slate-600">{result.booking.eventCode}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">{t.bookings.entryQrTier}</div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {result.booking.tierName || result.booking.tier}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">{t.bookings.entryQrTickets}</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5 tabular-nums">
                      {t.bookings.ticketsCount(result.booking.tickets)}
                    </div>
                  </div>
                  {result.booking.checkedInAtIso && (
                    <div className="col-span-2 text-emerald-700 font-medium">
                      {t.details.checkedInLabel} ·{' '}
                      {formatEventDate(result.booking.checkedInAtIso, lang)}{' '}
                      {formatEventTime(result.booking.checkedInAtIso, lang)}
                    </div>
                  )}
                </div>
              )}

              {result.status === 'valid' && result.booking && (
                <button
                  type="button"
                  disabled={checkingIn}
                  onClick={() => void runVerification(lastPayload || result.booking!.id, true)}
                  className="w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {checkingIn && <LoadingSpinner size="sm" inline tone="light" />}
                  <span>
                    {checkingIn ? t.admin.scanner.checkingIn : t.admin.scanner.checkInButton}
                  </span>
                </button>
              )}
            </div>
          )}

          <div className="bg-white border border-slate-300 rounded-xl sm:rounded-2xl overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-200">
              <h2 className="font-display text-base font-bold text-slate-900">
                {t.admin.scanner.recentScansHeading}
              </h2>
            </div>

            {recentScans.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-600">
                {t.admin.scanner.recentScansEmpty}
              </div>
            ) : (
              <ul className="divide-y divide-slate-200">
                {recentScans.map((entry) => {
                  const meta = getStatusMeta(entry.result);
                  return (
                    <li
                      key={entry.id}
                      className="p-4 flex items-center justify-between gap-4 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">
                          {entry.result.booking
                            ? `${entry.result.booking.userName} · ${entry.result.booking.eventTitle}`
                            : entry.payload}
                        </div>
                        <div className="text-slate-600 mt-0.5 truncate">
                          {entry.result.booking
                            ? `${entry.result.booking.tierName || entry.result.booking.tier} · ${t.bookings.ticketsCount(entry.result.booking.tickets)}`
                            : entry.result.message}
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-md font-semibold whitespace-nowrap shrink-0 ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
