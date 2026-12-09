import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * BarcodeDetector: API có sẵn của trình duyệt (Chrome / Edge Android, macOS, ChromeOS; Safari iOS 17+),
 * KHÔNG cần thư viện. Chrome Windows / Linux chưa có → dùng máy quét cầm tay hoặc nhập mã (D22).
 * TypeScript chưa có kiểu cho API này nên khai báo phần dùng tới.
 */
type DetectedBarcode = { rawValue: string }
type BarcodeDetectorLike = { detect(source: HTMLVideoElement): Promise<DetectedBarcode[]> }
type BarcodeDetectorCtor = new (options: { formats: string[] }) => BarcodeDetectorLike

function detectorCtor(): BarcodeDetectorCtor | null {
  const ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector
  return ctor ?? null
}

export type CameraState = 'unsupported' | 'idle' | 'starting' | 'on' | 'denied' | 'error'

/** Quét bao lâu một lần. Nhanh hơn không giúp gì (người còn đang đưa điện thoại vào) mà tốn pin. */
const SCAN_INTERVAL_MS = 250

/**
 * Bật camera sau, đọc QR liên tục, gọi onCode với mỗi mã đọc được (có thể lặp lại – người gọi tự lọc).
 * Camera chỉ bật khi người dùng bấm (trình duyệt hỏi quyền), tắt khi rời trang.
 * getUserMedia chỉ có trên https hoặc localhost: mở qua http://<IP LAN> sẽ là 'unsupported'.
 */
export function useQrCamera(onCode: (code: string) => void) {
  const supported = detectorCtor() !== null && !!navigator.mediaDevices?.getUserMedia
  const [state, setState] = useState<CameraState>(supported ? 'idle' : 'unsupported')
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<number | undefined>(undefined)
  const onCodeRef = useRef(onCode)
  useEffect(() => {
    onCodeRef.current = onCode
  })

  const stop = useCallback(() => {
    window.clearInterval(timerRef.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setState((s) => (s === 'unsupported' ? s : 'idle'))
  }, [])

  const start = useCallback(async () => {
    const Ctor = detectorCtor()
    const video = videoRef.current
    if (!Ctor || !video) return
    setState('starting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      streamRef.current = stream
      video.srcObject = stream
      await video.play()
      const detector = new Ctor({ formats: ['qr_code'] })
      let busy = false
      timerRef.current = window.setInterval(async () => {
        if (busy || video.readyState < 2) return
        busy = true
        try {
          const [first] = await detector.detect(video)
          if (first?.rawValue) onCodeRef.current(first.rawValue)
        } catch {
          // Khung hình lỗi lẻ tẻ: bỏ qua, lần sau quét tiếp.
        } finally {
          busy = false
        }
      }, SCAN_INTERVAL_MS)
      setState('on')
    } catch (error) {
      streamRef.current?.getTracks().forEach((t) => t.stop())
      streamRef.current = null
      const name = error instanceof DOMException ? error.name : ''
      setState(name === 'NotAllowedError' ? 'denied' : 'error')
    }
  }, [])

  useEffect(() => stop, [stop])

  return { state, videoRef, start, stop }
}
