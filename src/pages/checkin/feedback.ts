/**
 * Tiếng bíp + rung sau mỗi lần quét: ở cổng nhân viên nhìn khách chứ không nhìn màn hình.
 * Web Audio tạo âm trực tiếp, không cần file âm thanh. Trình duyệt chỉ cho phát sau một lần người dùng bấm
 * (bật camera / bấm Kiểm tra), nên AudioContext tạo lúc đó; chưa tạo được thì im lặng.
 */
let audio: AudioContext | null = null

export function unlockAudio() {
  try {
    audio ??= new AudioContext()
    void audio.resume()
  } catch {
    audio = null
  }
}

/** Hợp lệ: một tiếng cao, ngắn. Từ chối: hai tiếng trầm. */
export function signal(ok: boolean) {
  navigator.vibrate?.(ok ? 80 : [120, 80, 120])
  if (!audio) return
  const tones = ok ? [{ f: 1320, t: 0 }] : [{ f: 330, t: 0 }, { f: 330, t: 0.22 }]
  for (const { f, t } of tones) {
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.frequency.value = f
    osc.type = ok ? 'sine' : 'square'
    gain.gain.value = 0.08
    osc.connect(gain).connect(audio.destination)
    const at = audio.currentTime + t
    osc.start(at)
    osc.stop(at + 0.15)
  }
}
