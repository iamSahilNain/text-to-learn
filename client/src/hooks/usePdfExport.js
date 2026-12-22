import { useState } from 'react'
import { API_URL } from '../api'

const fileName = (title) => `${(title || 'course').replace(/[^\w]+/g, '-').toLowerCase()}.pdf`

// The jsPDF exporter is large, so it is only downloaded when it is needed.
export async function exportInBrowser(course) {
  const { exportCourseToPdf } = await import('../pdf')
  exportCourseToPdf(course)
}

// The server renders the PDF; if that fails for any reason, the browser does.
export async function exportFromServer(course, courseId) {
  let objectUrl = null
  try {
    const response = await fetch(`${API_URL}/api/courses/${courseId}/pdf`)
    if (!response.ok) throw new Error(`server export failed (HTTP ${response.status})`)
    const blob = await response.blob()
    // An empty body or an error page is not a PDF, however it is labelled.
    if (blob.size === 0 || !blob.type.includes('application/pdf')) {
      throw new Error('server export returned something other than a PDF')
    }
    objectUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = fileName(course.title)
    link.click()
  } catch {
    await exportInBrowser(course)
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl)
  }
}

export function usePdfExport(run) {
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')

  async function exportPdf() {
    setExporting(true)
    setError('')
    try {
      await run()
    } catch {
      setError('PDF export failed. Please try again.')
    } finally {
      setExporting(false)
    }
  }

  return { exportPdf, exporting, error }
}
