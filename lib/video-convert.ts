// 100% client-side video conversion.
// Decode: <video> element (mp4, webm, mov, m4v, ogv — anything the browser can play).
// Encode: canvas.captureStream + MediaRecorder → WebM (always) or MP4 (when the browser supports it).

export const VIDEO_INPUT_EXTS = ['mp4', 'webm', 'mov', 'm4v', 'ogv', 'mkv', 'avi']

export function isVideoFile(name: string): boolean {
  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  return VIDEO_INPUT_EXTS.includes(ext)
}

export type VideoTarget = 'webm' | 'mp4'

export interface VideoOptions {
  target: VideoTarget
  /** output height in px; 0 = keep original */
  maxHeight?: number
  /** strip audio track */
  mute?: boolean
  /** video bitrate in kbps */
  bitrate?: number
  /** trim start seconds */
  trimStart?: number
  /** trim end seconds (0 = full length) */
  trimEnd?: number
}

export interface VideoResult {
  blob: Blob
  filename: string
  width: number
  height: number
  durationSec: number
}

export interface VideoProbe {
  width: number
  height: number
  durationSec: number
  hasAudio: boolean
}

function pickMime(target: VideoTarget): string | null {
  const candidates =
    target === 'mp4'
      ? ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4']
      : ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c)) return c
  }
  return null
}

export function mp4RecordingSupported(): boolean {
  return pickMime('mp4') !== null
}

function loadVideo(file: File): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    video.crossOrigin = 'anonymous'
    video.src = URL.createObjectURL(file)
    video.onloadedmetadata = () => resolve(video)
    video.onerror = () => reject(new Error('Could not decode this video in the browser.'))
  })
}

export async function probeVideo(file: File): Promise<VideoProbe> {
  const video = await loadVideo(file)
  const hasAudio =
    (video as unknown as { mozHasAudio?: boolean }).mozHasAudio ??
    Boolean((video as unknown as { webkitAudioDecodedByteCount?: number }).webkitAudioDecodedByteCount) ??
    true
  const probe = {
    width: video.videoWidth,
    height: video.videoHeight,
    durationSec: video.duration,
    hasAudio,
  }
  URL.revokeObjectURL(video.src)
  return probe
}

export async function convertVideo(
  file: File,
  opts: VideoOptions,
  onProgress?: (pct: number) => void,
): Promise<VideoResult> {
  const mime = pickMime(opts.target)
  if (!mime) {
    throw new Error(
      opts.target === 'mp4'
        ? 'This browser cannot record MP4. Use WebM instead.'
        : 'This browser does not support video recording.',
    )
  }

  const video = await loadVideo(file)
  const srcW = video.videoWidth
  const srcH = video.videoHeight
  if (!srcW || !srcH) throw new Error('Could not read video dimensions.')

  const maxH = opts.maxHeight && opts.maxHeight > 0 ? Math.min(opts.maxHeight, srcH) : srcH
  const scale = maxH / srcH
  const outW = Math.round((srcW * scale) / 2) * 2
  const outH = Math.round(maxH / 2) * 2

  const start = Math.max(0, opts.trimStart ?? 0)
  const end = opts.trimEnd && opts.trimEnd > start ? Math.min(opts.trimEnd, video.duration) : video.duration
  const segment = Math.max(0.1, end - start)

  const canvas = document.createElement('canvas')
  canvas.width = outW
  canvas.height = outH
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable.')

  const canvasStream = canvas.captureStream(30)
  const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()]

  // Route audio through WebAudio so it lands in the recording (unless muted).
  let audioCtx: AudioContext | null = null
  if (!opts.mute) {
    try {
      audioCtx = new AudioContext()
      const src = audioCtx.createMediaElementSource(video)
      const dest = audioCtx.createMediaStreamDestination()
      src.connect(dest)
      const audioTrack = dest.stream.getAudioTracks()[0]
      if (audioTrack) tracks.push(audioTrack)
    } catch {
      audioCtx = null
    }
  }

  const stream = new MediaStream(tracks)
  const recorder = new MediaRecorder(stream, {
    mimeType: mime,
    videoBitsPerSecond: (opts.bitrate ?? 2500) * 1000,
  })
  const chunks: Blob[] = []
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data)
  }

  const done = new Promise<void>((resolve, reject) => {
    recorder.onstop = () => resolve()
    recorder.onerror = () => reject(new Error('Recording failed.'))
  })

  video.currentTime = start
  await new Promise<void>((resolve) => {
    video.onseeked = () => resolve()
    // some browsers fire immediately when start === 0
    if (start === 0 && video.readyState >= 2) resolve()
  })

  let raf = 0
  const draw = () => {
    ctx.drawImage(video, 0, 0, outW, outH)
    if (onProgress && Number.isFinite(video.duration)) {
      const pct = Math.min(99, Math.round(((video.currentTime - start) / segment) * 100))
      onProgress(Math.max(0, pct))
    }
    raf = requestAnimationFrame(draw)
  }

  recorder.start(250)
  draw()
  // With WebAudio routing the element must be unmuted for audio to reach the
  // recording graph (it is not audible: it only connects to the stream destination).
  video.muted = audioCtx === null
  await video.play()

  await new Promise<void>((resolve) => {
    const check = () => {
      if (video.currentTime >= end - 0.05 || video.ended) {
        resolve()
      } else {
        setTimeout(check, 100)
      }
    }
    check()
  })

  video.pause()
  cancelAnimationFrame(raf)
  recorder.stop()
  await done
  onProgress?.(100)

  if (audioCtx) void audioCtx.close()
  URL.revokeObjectURL(video.src)

  const ext = opts.target
  const base = file.name.replace(/\.[^.]+$/, '')
  const blob = new Blob(chunks, { type: mime.split(';')[0] })
  if (blob.size === 0) throw new Error('Conversion produced an empty file.')
  return { blob, filename: `${base}.${ext}`, width: outW, height: outH, durationSec: segment }
}
