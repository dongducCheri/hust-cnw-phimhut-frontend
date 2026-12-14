import type { SubtitleCue } from '../types/subtitle'

const TIMING = /^\s*((?:\d+:)?\d{1,2}:\d{2}\.\d{1,3})\s*-->\s*((?:\d+:)?\d{1,2}:\d{2}\.\d{1,3})/

function toSeconds(ts: string): number {
  const [clock, millis = '0'] = ts.split('.')
  const parts = clock.split(':').map(Number)
  while (parts.length < 3) parts.unshift(0)
  const [h, m, s] = parts
  return h * 3600 + m * 60 + s + Number(millis.padEnd(3, '0')) / 1000
}

// Parse WebVTT (backend đã chuẩn hoá) thành danh sách câu thoại, sắp theo thời gian bắt đầu.
export function parseVtt(vtt: string): SubtitleCue[] {
  const cues: SubtitleCue[] = []
  const blocks = vtt.replace(/\r\n?/g, '\n').split(/\n{2,}/)

  for (const block of blocks) {
    const lines = block.split('\n')
    const timingIndex = lines.findIndex((l) => TIMING.test(l))
    if (timingIndex === -1) continue

    const match = lines[timingIndex].match(TIMING)!
    const text = lines
      .slice(timingIndex + 1)
      .join('\n')
      .replace(/<[^>]+>/g, '') // bỏ thẻ định dạng VTT như <i>, <b>, <c.yellow>
      .trim()
    if (!text) continue

    cues.push({ start: toSeconds(match[1]), end: toSeconds(match[2]), text })
  }

  return cues.sort((a, b) => a.start - b.start)
}

export function activeCueText(cues: SubtitleCue[], time: number): string {
  return cues
    .filter((c) => c.start <= time && time < c.end)
    .map((c) => c.text)
    .join('\n')
}
