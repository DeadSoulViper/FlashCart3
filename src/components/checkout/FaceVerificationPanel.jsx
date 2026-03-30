import { useEffect, useRef, useState } from 'react'
import { Camera, CheckCircle2, RefreshCcw, ScanFace, ShieldAlert, Square } from 'lucide-react'
import { useTheme } from '../../hooks/useTheme'

const REQUIRED_STABLE_FRAMES = 3
const MEDIAPIPE_WASM_PATH = '/mediapipe'
const MEDIAPIPE_MODEL_PATH = 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite'

function getErrorMessage(error) {
  if (!error) return 'Live face verification could not start.'
  if (typeof error === 'string') return error
  if (error.name === 'NotAllowedError') return 'Camera permission was denied. Allow camera access and try again.'
  if (error.name === 'NotFoundError') return 'No front camera was found on this device.'
  if (error.name === 'NotReadableError') return 'The camera is busy in another app. Close it there and try again.'
  if (error.message?.includes('fetch')) return 'Face detector assets could not be loaded. Check your internet connection and retry.'
  return error.message || 'Live face verification could not start.'
}

export default function FaceVerificationPanel({ faceVerification, onVerified, onReset }) {
  const { isDark } = useTheme()
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const detectorRef = useRef(null)
  const detectorTypeRef = useRef(null)
  const mediapipeRef = useRef(null)
  const timeoutRef = useRef(null)
  const activeRef = useRef(false)
  const stableFramesRef = useRef(faceVerification.stableFrames || 0)

  const [status, setStatus] = useState(faceVerification.verified ? 'verified' : 'idle')
  const [stableFrames, setStableFrames] = useState(faceVerification.stableFrames || 0)
  const [detectorLabel, setDetectorLabel] = useState(faceVerification.method === 'native-face-detector' ? 'Native browser detector' : faceVerification.method === 'mediapipe-face-detector' ? 'MediaPipe detector' : 'Preparing detector')
  const [message, setMessage] = useState(
    faceVerification.verified
      ? 'A live face was detected successfully. You can continue to payment.'
      : 'Start the front camera and keep one face inside the frame until verification completes.',
  )

  const supportsCamera = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia

  const stopCamera = () => {
    activeRef.current = false
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
    const stream = streamRef.current
    if (stream) {
      stream.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.pause()
      videoRef.current.srcObject = null
    }
  }

  useEffect(() => () => stopCamera(), [])

  useEffect(
    () => () => {
      if (detectorTypeRef.current === 'mediapipe' && detectorRef.current?.close) {
        detectorRef.current.close()
      }
    },
    [],
  )

  useEffect(() => {
    if (faceVerification.verified) {
      setStatus('verified')
      stableFramesRef.current = faceVerification.stableFrames || REQUIRED_STABLE_FRAMES
      setStableFrames(stableFramesRef.current)
      setDetectorLabel(faceVerification.method === 'native-face-detector' ? 'Native browser detector' : faceVerification.method === 'mediapipe-face-detector' ? 'MediaPipe detector' : 'Live detector')
      setMessage('A live face was detected successfully. You can continue to payment.')
    } else if (status === 'verified') {
      setStatus('idle')
      stableFramesRef.current = 0
      setStableFrames(0)
      setDetectorLabel('Preparing detector')
      setMessage('Start the front camera and keep one face inside the frame until verification completes.')
    }
  }, [faceVerification.verified, faceVerification.stableFrames, faceVerification.method, status])

  const initDetector = async () => {
    if (detectorRef.current) return detectorRef.current

    if ('FaceDetector' in window) {
      detectorRef.current = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 1 })
      detectorTypeRef.current = 'native'
      setDetectorLabel('Native browser detector')
      return detectorRef.current
    }

    if (!mediapipeRef.current) {
      mediapipeRef.current = import('@mediapipe/tasks-vision')
    }

    const { FaceDetector, FilesetResolver } = await mediapipeRef.current
    const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_PATH)
    try {
      detectorRef.current = await FaceDetector.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MEDIAPIPE_MODEL_PATH,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        minDetectionConfidence: 0.55,
      })
    } catch {
      detectorRef.current = await FaceDetector.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MEDIAPIPE_MODEL_PATH,
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        minDetectionConfidence: 0.55,
      })
    }
    detectorTypeRef.current = 'mediapipe'
    setDetectorLabel('MediaPipe detector')
    return detectorRef.current
  }

  const detectFace = async () => {
    if (!activeRef.current || !videoRef.current) return

    try {
      const detector = await initDetector()
      const detections =
        detectorTypeRef.current === 'native'
          ? await detector.detect(videoRef.current)
          : detector.detectForVideo(videoRef.current, performance.now()).detections || []

      if (!activeRef.current) return

      if (detections.length > 0) {
        const nextStableFrames = Math.min(stableFramesRef.current + 1, REQUIRED_STABLE_FRAMES)
        stableFramesRef.current = nextStableFrames
        setStableFrames(nextStableFrames)
        setMessage(`Face detected. Hold steady for ${Math.max(REQUIRED_STABLE_FRAMES - nextStableFrames, 0)} more check(s).`)

        if (nextStableFrames >= REQUIRED_STABLE_FRAMES) {
          stopCamera()
          setStatus('verified')
          setMessage('A live face was detected successfully. You can continue to payment.')
          onVerified?.({
            method: detectorTypeRef.current === 'native' ? 'native-face-detector' : 'mediapipe-face-detector',
            stableFrames: nextStableFrames,
          })
          return
        }
      } else {
        stableFramesRef.current = 0
        setStableFrames(0)
        setMessage('No face detected yet. Keep your face centered, well lit, and inside the frame.')
      }
    } catch (error) {
      stopCamera()
      setStatus('error')
      stableFramesRef.current = 0
      setStableFrames(0)
      setMessage(getErrorMessage(error))
      return
    }

    timeoutRef.current = window.setTimeout(() => {
      detectFace().catch(() => {})
    }, 450)
  }

  const startVerification = async () => {
    if (!supportsCamera) {
      setStatus('error')
      setMessage('This browser cannot access the camera. Open FlashCart in a browser with camera support and permissions enabled.')
      return
    }

    stopCamera()
    onReset?.()
    setStatus('requesting')
    stableFramesRef.current = 0
    setStableFrames(0)
    setMessage('Loading the live detector and requesting front camera access...')

    try {
      await initDetector()

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 720 },
          height: { ideal: 720 },
        },
        audio: false,
      })

      if (!videoRef.current) {
        stream.getTracks().forEach((track) => track.stop())
        throw new Error('Camera preview is not available right now.')
      }

      streamRef.current = stream
      videoRef.current.srcObject = stream
      await videoRef.current.play()

      activeRef.current = true
      setStatus('scanning')
      setMessage('Front camera is live. Keep one face centered until verification completes.')
      detectFace().catch((error) => {
        stopCamera()
        setStatus('error')
        stableFramesRef.current = 0
        setStableFrames(0)
        setMessage(getErrorMessage(error))
      })
    } catch (error) {
      stopCamera()
      setStatus('error')
      stableFramesRef.current = 0
      setStableFrames(0)
      setMessage(getErrorMessage(error))
    }
  }

  const panelClass = isDark ? 'border border-white/10 bg-white/5' : 'border border-amber-100 bg-[#fffaf3]'
  const previewClass = isDark ? 'bg-slate-950/80 text-slate-300' : 'bg-slate-950 text-white'
  const progressTone =
    status === 'verified'
      ? 'text-emerald-500'
      : status === 'error'
        ? 'text-rose-500'
        : isDark
          ? 'text-slate-300'
          : 'text-slate-600'

  return (
    <div className={`mt-4 rounded-[1.5rem] p-4 ${panelClass}`}>
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <ScanFace size={18} className="text-cyan-400" />
            <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Live face verification</p>
          </div>
          <p className={`mt-2 text-sm leading-6 ${progressTone}`}>{message}</p>
          <p className={`mt-2 text-xs ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
            This uses the browser camera and a live detector, not a timed simulation.
          </p>
        </div>

        <div className={`flex min-w-[220px] flex-col items-center rounded-[1.5rem] p-3 ${previewClass}`}>
          <div className="relative aspect-square w-full overflow-hidden rounded-[1.25rem] border border-white/10 bg-black">
            <video ref={videoRef} playsInline muted autoPlay className="h-full w-full object-cover" />
            <div className="pointer-events-none absolute inset-4 rounded-[1.5rem] border border-cyan-300/70" />
            <div className="pointer-events-none absolute inset-x-10 inset-y-16 rounded-[999px] border border-dashed border-white/30" />
          </div>
          <div className="mt-3 flex w-full items-center justify-between text-xs">
            <span className="inline-flex items-center gap-2">
              {status === 'verified' ? <CheckCircle2 size={14} className="text-emerald-400" /> : <Camera size={14} className="text-cyan-300" />}
              {status}
            </span>
            <span>{stableFrames}/{REQUIRED_STABLE_FRAMES} checks</span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => startVerification()} className="secondary-button" disabled={status === 'requesting' || status === 'scanning'}>
          <ScanFace size={16} />
          <span>{status === 'verified' ? 'Scan again' : status === 'scanning' ? 'Scanning...' : 'Start face scan'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            stopCamera()
            onReset?.()
            setStatus('idle')
            stableFramesRef.current = 0
            setStableFrames(0)
            setDetectorLabel('Preparing detector')
            setMessage('Start the front camera and keep one face inside the frame until verification completes.')
          }}
          className="secondary-button"
        >
          <RefreshCcw size={16} />
          <span>Reset</span>
        </button>
        <div className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm ${status === 'error' ? (isDark ? 'bg-rose-400/10 text-rose-200' : 'bg-rose-50 text-rose-700') : status === 'verified' ? (isDark ? 'bg-emerald-400/10 text-emerald-200' : 'bg-emerald-50 text-emerald-700') : isDark ? 'bg-white/5 text-slate-300' : 'bg-white text-slate-700'}`}>
          {status === 'error' ? <ShieldAlert size={16} /> : <Square size={14} />}
          <span>{supportsCamera ? detectorLabel : 'Browser camera support missing'}</span>
        </div>
      </div>
    </div>
  )
}
