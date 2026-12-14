import { useEffect, useRef, useState } from 'react'
import { MAX_VOICE_SECONDS } from './chat'

export type VoiceDraft = { audioUrl: string; audioSeconds: number }

const MIC_ERROR = "We couldn't use your microphone. Allow it in your browser settings, then try again."

/** How many recent loudness readings the meter keeps, and how often one is taken. */
const LEVELS = 80
const LEVEL_EVERY_MS = 80

/** Calls `onLevel` with the microphone's loudness (0 to 1) until the returned stop is called. */
function meter(stream: MediaStream, onLevel: (level: number) => void) {
  const context = new AudioContext()
  const analyser = context.createAnalyser()
  analyser.fftSize = 512
  context.createMediaStreamSource(stream).connect(analyser)
  const wave = new Uint8Array(analyser.fftSize)
  const timer = setInterval(() => {
    analyser.getByteTimeDomainData(wave)
    // Root mean square around the silent midpoint, lifted so normal speech fills the meter.
    const power = wave.reduce((sum, v) => sum + ((v - 128) / 128) ** 2, 0) / wave.length
    onLevel(Math.min(1, Math.sqrt(power) * 4))
  }, LEVEL_EVERY_MS)
  return () => {
    clearInterval(timer)
    void context.close()
  }
}

const asDataUrl = (blob: Blob) =>
  new Promise<string>((done, fail) => {
    const reader = new FileReader()
    reader.onload = () => done(reader.result as string)
    reader.onerror = () => fail(reader.error)
    reader.readAsDataURL(blob)
  })

/** Records one voice note: start, stop (or the 2 minute limit), then a draft to send or throw away. */
export function useVoiceRecorder() {
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [levels, setLevels] = useState<number[]>([])
  const [draft, setDraft] = useState<VoiceDraft | null>(null)
  const [error, setError] = useState<string | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const discarded = useRef(false)

  const stop = () => {
    if (recorder.current?.state === 'recording') recorder.current.stop()
  }

  const discard = () => {
    discarded.current = true
    stop()
    setDraft(null)
  }

  const start = async () => {
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const chunks: Blob[] = []
      const next = new MediaRecorder(stream)
      const began = Date.now()
      next.ondataavailable = e => chunks.push(e.data)
      setLevels([])
      const stopMeter = meter(stream, level => setLevels(list => [...list.slice(1 - LEVELS), level]))
      next.onstop = async () => {
        stopMeter()
        stream.getTracks().forEach(track => track.stop())
        setRecording(false)
        if (discarded.current) return
        const audioSeconds = Math.min(MAX_VOICE_SECONDS, Math.max(1, Math.round((Date.now() - began) / 1000)))
        setDraft({ audioUrl: await asDataUrl(new Blob(chunks, { type: next.mimeType })), audioSeconds })
      }
      discarded.current = false
      recorder.current = next
      next.start()
      setSeconds(0)
      setRecording(true)
    } catch {
      setError(MIC_ERROR)
    }
  }

  useEffect(() => {
    if (!recording) return
    const began = Date.now()
    const timer = setInterval(() => {
      const passed = (Date.now() - began) / 1000
      setSeconds(passed)
      if (passed >= MAX_VOICE_SECONDS) stop()
    }, 250)
    return () => clearInterval(timer)
  }, [recording])

  // Leaving the chat drops the recording and releases the microphone.
  useEffect(
    () => () => {
      discarded.current = true
      stop()
    },
    [],
  )

  return { recording, seconds, levels, draft, error, start, stop, discard }
}
