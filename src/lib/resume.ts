/** Longer than any normal resume, so one odd file can't use up the session. */
const MAX_CHARACTERS = 20_000;

/**
 * Reads the words in a resume, in the browser, so the file itself is never
 * uploaded. Returns an empty string for scans and photos, which have no text.
 */
export async function readResume(file: File) {
  const { extractText } = await import("unpdf");
  const { text } = await extractText(new Uint8Array(await file.arrayBuffer()), {
    mergePages: true,
  });
  return text.trim().slice(0, MAX_CHARACTERS);
}
