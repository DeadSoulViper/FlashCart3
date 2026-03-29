import { useEffect, useId, useRef, useState } from 'react'
import { Camera, ImagePlus, LoaderCircle, RefreshCcw } from 'lucide-react'
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'
import { toast } from 'sonner'
import { useTheme } from '../../hooks/useTheme'

const RETAIL_FORMATS = [
  Html5QrcodeSupportedFormats.QR_CODE,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.CODE_93,
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.ITF,
]

function getScannerErrorMessage(error, fallback) {
  if (typeof error === 'string') return error
  if (error instanceof Error && error.message) return error.message
  return fallback
}

export default function BarcodeScanner({ onDetected }) {
  const { isDark } = useTheme()
  const scannerId = useId().replace(/:/g, '')
  const [active, setActive] = useState(false)
  const [starting, setStarting] = useState(false)
  const [imageScanning, setImageScanning] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [lastDetected, setLastDetected] = useState('')
  const [hint, setHint] = useState('Hold the barcode horizontally inside the guide and keep the phone steady.')
  const lastScanRef = useRef({ code: '', at: 0 })
  const scannerRef = useRef(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    if (!active) return undefined

    let scanner = null
    let mounted = true

    async function startScanner() {
      setStarting(true)
      setCameraError('')
      setHint('Point the camera at the barcode, avoid glare, and fill the wide guide area.')
      try {
        if (typeof window === 'undefined' || typeof document === 'undefined') {
          throw new Error('Camera access is only available in the browser.')
        }
        if (!navigator?.mediaDevices?.getUserMedia) {
          throw new Error('This browser does not support camera access.')
        }
        const mountNode = document.getElementById(scannerId)
        if (!mountNode) {
          throw new Error('Scanner view failed to initialize.')
        }

        const cameras = await Html5Qrcode.getCameras()
        if (!cameras?.length) {
          throw new Error('No camera was found on this device.')
        }

        scanner = new Html5Qrcode(scannerId, false)
        scannerRef.current = scanner
        await scanner.start(
          {
            facingMode: 'environment',
          },
          {
            fps: 12,
            aspectRatio: 1.777778,
            qrbox: { width: 360, height: 140 },
            disableFlip: true,
            formatsToSupport: RETAIL_FORMATS,
          },
          async (decodedText) => {
            if (!mounted) return
            const now = Date.now()
            if (lastScanRef.current.code === decodedText && now - lastScanRef.current.at < 1500) {
              return
            }
            lastScanRef.current = { code: decodedText, at: now }
            setLastDetected(decodedText)
            setHint('Barcode detected. Adding product to your cart.')
            try {
              const handled = await onDetected(decodedText)
              if (handled !== false) {
                toast.success(`Scanned ${decodedText}`)
              }
            } catch (detectionError) {
              toast.error(getScannerErrorMessage(detectionError, 'Barcode was read but could not be processed.'))
            }
          },
          () => {},
        )
      } catch (error) {
        const message = getScannerErrorMessage(error, 'Unable to access camera')
        setCameraError(message)
        toast.error(message)
        setHint('Camera start failed. Try Scan from image for your saved photos.')
        setActive(false)
      } finally {
        if (mounted) setStarting(false)
      }
    }

    startScanner()

    return () => {
      mounted = false
      scannerRef.current = null
      if (!scanner) return
      scanner
        .stop()
        .catch(() => {})
        .finally(() => {
          scanner?.clear().catch(() => {})
        })
    }
  }, [active, onDetected, scannerId])

  async function handleImageFile(file) {
    if (!file) return
    setImageScanning(true)
    setCameraError('')
    setHint('Trying to decode the barcode from the selected image.')
    try {
      const scanner = scannerRef.current || new Html5Qrcode(scannerId, false)
      const result = await scanner.scanFileV2(file, true)
      const decodedText = result.decodedText
      setLastDetected(decodedText)
      setHint('Image decoded successfully. Adding product to your cart.')
      await onDetected(decodedText)
      toast.success(`Scanned ${decodedText} from image`)
    } catch (error) {
      toast.error(getScannerErrorMessage(error, 'Could not detect a barcode in that image. Try a sharper, closer photo with less glare.'))
      setHint('Image scan failed. Try another photo where the barcode fills more of the frame.')
    } finally {
      setImageScanning(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <div className={`rounded-[2rem] p-5 ${isDark ? 'border border-white/10 bg-slate-950/60' : 'border border-amber-200 bg-[#fffaf4] shadow-[0_18px_50px_rgba(180,83,9,0.10)]'}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Smart scan</p>
          <h3 className={`mt-2 text-xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Retail barcode and QR scanner</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setActive((current) => !current)} className="secondary-button">
            {starting ? <LoaderCircle size={18} className="animate-spin" /> : <Camera size={18} />}
            <span>{active ? 'Stop' : 'Start'} camera</span>
          </button>
          <button type="button" onClick={() => fileInputRef.current?.click()} className="secondary-button" disabled={imageScanning}>
            {imageScanning ? <LoaderCircle size={18} className="animate-spin" /> : <ImagePlus size={18} />}
            <span>Scan from image</span>
          </button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => handleImageFile(event.target.files?.[0] || null)}
      />

      <div className={`mt-5 overflow-hidden rounded-[1.5rem] border border-dashed p-3 ${isDark ? 'border-white/10 bg-slate-900/80' : 'border-amber-200 bg-white/70'}`}>
        <div id={scannerId} className="min-h-[260px] rounded-[1rem]" />
        {cameraError ? (
          <div className={`mx-3 mt-3 rounded-[1rem] border px-4 py-3 text-sm ${isDark ? 'border-rose-400/20 bg-rose-400/10 text-rose-100' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>
            {cameraError}
          </div>
        ) : null}
        {!active ? (
          <div className="p-6 text-center">
            <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Start the camera for live scan or use Scan from image for the barcode photos you shared.
            </p>
            <div className={`mx-auto mt-4 flex max-w-[320px] items-center justify-center rounded-[1rem] border px-4 py-3 text-xs ${isDark ? 'border-cyan-400/20 bg-cyan-400/10 text-cyan-200' : 'border-cyan-200 bg-cyan-50 text-cyan-700'}`}>
              Wide barcode mode is enabled for EAN and UPC retail labels.
            </div>
          </div>
        ) : (
          <div className="px-3 pb-2 pt-4 text-center">
            <div className={`mx-auto mb-3 flex max-w-[320px] items-center justify-center gap-2 rounded-[1rem] border px-4 py-3 text-xs ${isDark ? 'border-white/10 bg-white/5 text-slate-300' : 'border-amber-200 bg-[#fffaf3] text-slate-700'}`}>
              <RefreshCcw size={14} />
              <span>{hint}</span>
            </div>
            {lastDetected ? (
              <p className={`mt-2 text-xs font-medium ${isDark ? 'text-cyan-300' : 'text-cyan-600'}`}>Last scanned: {lastDetected}</p>
            ) : null}
          </div>
        )}
      </div>
    </div>
  )
}
