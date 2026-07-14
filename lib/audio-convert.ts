// 100% client-side audio conversion.
// Decode: Web Audio API (mp3, wav, ogg, m4a/aac, flac, webm — anything the browser can decode).
// Encode: WAV (pure JS PCM writer) and MP3 (lamejs).

import { Mp3Encoder } from '@breezystack/lamejs'

export type AudioTarget = 'mp3' | 'wav'

export const AUDIO_INPUT_EXTS = ['mp3', 'wav', 'ogg', 'oga', 'm4a', 'aac', 'flac', 'webm', 'opus']

export function isAudioFile(name: string): boolean {
  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  return AUDIO_INPUT_EXTS.includes(ext)
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function formatDuration(seconds: number): string {
  const s = Math.round(seconds)
  const m = Math.floor(s / 60)
  const rest = s % 60
  return `${m}:${String(rest).padStart(2, '0')}`
}

export interface AudioResult {
  blob: Blob
  filename: string
  durationSec: number
  sampleRate: number
  channels: number
}

export interface AudioOptions {
  target: AudioTarget
  /** playback speed multiplier, 1 = unchanged */
  speed?: number
  /** gain multiplier, 1 = unchanged */
  volume?: number
  /** mp3 bitrate kbps */
  bitrate?: number
  /** trim start (seconds) */
  trimStart?: number
  /** trim end (seconds from start of file); 0/undefined = until end */
  trimEnd?: number
}

async function decodeToBuffer(file: File): Promise<AudioBuffer> {
  const arrayBuffer = await file.arrayBuffer()
  const AC: typeof AudioContext =
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  const ctx = new AC()
  try {
    return await ctx.decodeAudioData(arrayBuffer)
  } finally {
    void ctx.close()
  }
}

/** Render buffer through an OfflineAudioContext applying speed/volume/trim. */
async function processBuffer(buffer: AudioBuffer, opts: AudioOptions): Promise<AudioBuffer> {
  const speed = opts.speed && opts.speed > 0 ? opts.speed : 1
  const volume = opts.volume ?? 1
  const start = Math.max(0, opts.trimStart ?? 0)
  const end = opts.trimEnd && opts.trimEnd > start ? Math.min(opts.trimEnd, buffer.duration) : buffer.duration
  const sourceDuration = Math.max(0.01, end - start)
  const outDuration = sourceDuration / speed

  if (speed === 1 && volume === 1 && start === 0 && end === buffer.duration) return buffer

  const channels = Math.min(2, buffer.numberOfChannels)
  const offline = new OfflineAudioContext(channels, Math.ceil(outDuration * buffer.sampleRate), buffer.sampleRate)
  const src = offline.createBufferSource()
  src.buffer = buffer
  src.playbackRate.value = speed
  const gain = offline.createGain()
  gain.gain.value = volume
  src.connect(gain)
  gain.connect(offline.destination)
  src.start(0, start, sourceDuration)
  return offline.startRendering()
}

function encodeWav(buffer: AudioBuffer): Blob {
  const channels = Math.min(2, buffer.numberOfChannels)
  const sampleRate = buffer.sampleRate
  const length = buffer.length
  const bytesPerSample = 2
  const blockAlign = channels * bytesPerSample
  const dataSize = length * blockAlign
  const out = new ArrayBuffer(44 + dataSize)
  const view = new DataView(out)

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i))
  }
  writeStr(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeStr(8, 'WAVE')
  writeStr(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, channels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, 16, true)
  writeStr(36, 'data')
  view.setUint32(40, dataSize, true)

  const chans: Float32Array[] = []
  for (let c = 0; c < channels; c++) chans.push(buffer.getChannelData(c))
  let offset = 44
  for (let i = 0; i < length; i++) {
    for (let c = 0; c < channels; c++) {
      const s = Math.max(-1, Math.min(1, chans[c][i]))
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true)
      offset += 2
    }
  }
  return new Blob([out], { type: 'audio/wav' })
}

function floatTo16(data: Float32Array): Int16Array {
  const out = new Int16Array(data.length)
  for (let i = 0; i < data.length; i++) {
    const s = Math.max(-1, Math.min(1, data[i]))
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff
  }
  return out
}

function encodeMp3(buffer: AudioBuffer, bitrate: number): Blob {
  const channels = Math.min(2, buffer.numberOfChannels)
  const sampleRate = buffer.sampleRate
  const encoder = new Mp3Encoder(channels, sampleRate, bitrate)
  const left = floatTo16(buffer.getChannelData(0))
  const right = channels === 2 ? floatTo16(buffer.getChannelData(1)) : undefined

  const chunkSize = 1152
  const parts: Uint8Array[] = []
  for (let i = 0; i < left.length; i += chunkSize) {
    const l = left.subarray(i, i + chunkSize)
    const r = right ? right.subarray(i, i + chunkSize) : undefined
    const encoded = channels === 2 && r ? encoder.encodeBuffer(l, r) : encoder.encodeBuffer(l)
    if (encoded.length > 0) parts.push(new Uint8Array(encoded))
  }
  const flush = encoder.flush()
  if (flush.length > 0) parts.push(new Uint8Array(flush))
  return new Blob(parts as BlobPart[], { type: 'audio/mpeg' })
}

export async function convertAudio(file: File, opts: AudioOptions): Promise<AudioResult> {
  const decoded = await decodeToBuffer(file)
  const processed = await processBuffer(decoded, opts)
  const base = file.name.replace(/\.[^.]+$/, '')
  const blob = opts.target === 'wav' ? encodeWav(processed) : encodeMp3(processed, opts.bitrate ?? 192)
  return {
    blob,
    filename: `${base}.${opts.target}`,
    durationSec: processed.duration,
    sampleRate: processed.sampleRate,
    channels: Math.min(2, processed.numberOfChannels),
  }
}

/** Probe duration/channels without converting. */
export async function probeAudio(file: File): Promise<{ durationSec: number; sampleRate: number; channels: number }> {
  const b = await decodeToBuffer(file)
  return { durationSec: b.duration, sampleRate: b.sampleRate, channels: b.numberOfChannels }
}
