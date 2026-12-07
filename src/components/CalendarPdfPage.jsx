import { useEffect, useRef, useState } from 'react'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs'
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import regularFont from 'pdfjs-dist/standard_fonts/LiberationSans-Regular.ttf?url'
import boldFont from 'pdfjs-dist/standard_fonts/LiberationSans-Bold.ttf?url'
import italicFont from 'pdfjs-dist/standard_fonts/LiberationSans-Italic.ttf?url'
import boldItalicFont from 'pdfjs-dist/standard_fonts/LiberationSans-BoldItalic.ttf?url'
import { CALENDAR_DOWNLOAD_YEAR } from '../calendarDownloads.js'

GlobalWorkerOptions.workerSrc = pdfWorkerUrl

const fonts = {
  'LiberationSans-Regular.ttf': regularFont,
  'LiberationSans-Bold.ttf': boldFont,
  'LiberationSans-Italic.ttf': italicFont,
  'LiberationSans-BoldItalic.ttf': boldItalicFont,
}

class CalendarPdfFonts {
  async fetch({ kind, filename }) {
    const url = kind === 'standardFontDataUrl' && fonts[filename]
    if (!url) throw new Error('Unsupported calendar PDF resource')
    const response = await fetch(url)
    if (!response.ok) throw new Error('Calendar PDF font could not be loaded')
    return new Uint8Array(await response.arrayBuffer())
  }
}

async function readPageLink(document, viewport, annotation) {
  if (annotation.subtype !== 'Link') return null
  const destination = typeof annotation.dest === 'string'
    ? await document.getDestination(annotation.dest)
    : annotation.dest
  const target = destination?.[0]
  const page = typeof target === 'number' ? target : target ? await document.getPageIndex(target) : null
  const url = /^https?:/i.test(annotation.url ?? '') ? annotation.url : null
  if (page === null && !url) return null

  const [left, bottom, right, top] = annotation.rect
  const [x1, y1] = viewport.convertToViewportPoint(left, bottom)
  const [x2, y2] = viewport.convertToViewportPoint(right, top)
  return {
    id: annotation.id, page, url,
    style: {
      left: (100 * Math.min(x1, x2) / viewport.width) + '%',
      top: (100 * Math.min(y1, y2) / viewport.height) + '%',
      width: (100 * Math.abs(x2 - x1) / viewport.width) + '%',
      height: (100 * Math.abs(y2 - y1) / viewport.height) + '%',
    },
  }
}

function PdfPage({ document, pageIndex, label, locale, onPageChange }) {
  const canvasRef = useRef(null)
  const [rendered, setRendered] = useState(null)

  useEffect(() => {
    const canvas = canvasRef.current
    let active = true
    let renderTask

    async function render() {
      const page = await document.getPage(pageIndex + 1)
      if (!active) return
      const viewport = page.getViewport({ scale: 2 })
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      renderTask = page.render({ canvas, viewport })
      const [annotations] = await Promise.all([page.getAnnotations(), renderTask.promise])
      if (!active) return
      const links = (await Promise.allSettled(annotations.map(annotation => readPageLink(document, viewport, annotation))))
        .flatMap(result => result.status === 'fulfilled' && result.value ? [result.value] : [])
      if (active) setRendered({ links })
    }

    render().catch(() => {
      if (active) setRendered({ error: true })
    })
    return () => {
      active = false
      renderTask?.cancel()
    }
  }, [document, pageIndex])

  const ready = rendered && !rendered.error
  const monthName = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' })
  return (
    <div className="calendar-download-pdf-page" aria-busy={!rendered}>
      <canvas ref={canvasRef} role="img" aria-label={label} hidden={!ready} />
      {!ready && <p className="calendar-download-preview-message" role="status">
        {rendered?.error ? 'This page could not be previewed. The PDF is available to download.' : 'Rendering PDF page…'}
      </p>}
      {rendered?.links?.map(link => link.page !== null ? (
        <button key={link.id} type="button" className="calendar-download-pdf-link" style={link.style}
          lang={locale} aria-label={link.page === 0 ? 'Year overview' : monthName.format(new Date(Date.UTC(CALENDAR_DOWNLOAD_YEAR, link.page - 1, 1)))}
          onClick={() => onPageChange(link.page)} />
      ) : (
        <a key={link.id} className="calendar-download-pdf-link" style={link.style} href={link.url}
          target="_blank" rel="noopener noreferrer" aria-label={'Open ' + new URL(link.url).hostname} />
      ))}
    </div>
  )
}

export default function CalendarPdfPage({ bytes, pageIndex, ...props }) {
  const [opened, setOpened] = useState(null)
  useEffect(() => {
    // PDF.js transfers this buffer to its worker. The original bytes remain
    // available for the download from the same generated document.
    const task = getDocument({
      data: bytes.slice(), BinaryDataFactory: CalendarPdfFonts, useSystemFonts: false, useWasm: false,
    })
    let active = true
    task.promise.then(
      document => { if (active) setOpened({ bytes, document }) },
      () => { if (active) setOpened({ bytes, error: true }) },
    )
    return () => {
      active = false
      task.destroy().catch(() => {})
    }
  }, [bytes])

  if (opened?.bytes !== bytes || opened.error) {
    return <p className="calendar-download-preview-message" role="status">
      {opened?.error ? 'The preview could not be opened. The PDF is available to download.' : 'Opening PDF preview…'}
    </p>
  }

  return <PdfPage key={pageIndex} document={opened.document} pageIndex={pageIndex} {...props} />
}
