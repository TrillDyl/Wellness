/**
 * Hands a file to the user. On iPhone this opens the share sheet (Save to Files, AirDrop…);
 * where sharing files isn't supported it downloads instead.
 * Resolves false if the user dismissed the share sheet.
 */
export async function shareOrDownload(name: string, text: string, type = 'application/json'): Promise<boolean> {
  const file = new File([text], name, { type })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return true
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false
      // Some browsers advertise file sharing but refuse it; fall back to a download.
    }
  }
  const url = URL.createObjectURL(file)
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}
