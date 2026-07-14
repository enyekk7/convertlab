// Simple in-memory handoff so a file dropped on the landing page
// can be picked up by the converter page after client-side navigation.
let pendingFile: File | null = null

export function setPendingFile(file: File) {
  pendingFile = file
}

export function takePendingFile(): File | null {
  const file = pendingFile
  pendingFile = null
  return file
}
