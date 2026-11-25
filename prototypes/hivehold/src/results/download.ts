// Hands the browser a text file to save.
export function downloadText(name: string, text: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  // WebKit cancels the download if the URL is revoked synchronously.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
