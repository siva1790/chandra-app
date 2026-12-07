import { calendarSourcePath } from './calendarDownloads.js'

function buildPdfInWorker(options, source, signal) {
  signal.throwIfAborted()
  const worker = new Worker(new URL('./calendarPdf.worker.js', import.meta.url), { type: 'module' })
  let cancel
  return new Promise((resolve, reject) => {
    cancel = () => reject(signal.reason)
    signal.addEventListener('abort', cancel, { once: true })
    worker.onerror = () => reject(new Error('Calendar PDF worker failed'))
    worker.onmessage = ({ data }) => {
      if (data.error) reject(new Error(data.error))
      else resolve(data.bytes)
    }
    worker.postMessage({ ...options, source })
  }).finally(() => {
    signal.removeEventListener('abort', cancel)
    worker.terminate()
  })
}

export async function loadCalendarPdf(options, signal) {
  const source = calendarSourcePath(options)
  if (!source || options.month !== null) return buildPdfInWorker(options, source, signal)
  const response = await fetch(source, { signal })
  if (!response.ok) throw new Error('Calendar PDF is unavailable')
  return new Uint8Array(await response.arrayBuffer())
}
