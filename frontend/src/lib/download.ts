/** Saves plain text as a file, for receipts and certificates until the API sends real documents. */
export function downloadText(filename: string, lines: string[]) {
  const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/plain' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
