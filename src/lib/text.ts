/** Split text into user-perceived grapheme clusters (keeps Myanmar marks and emoji intact). */
export function splitGraphemes(text: string, locale = "en"): string[] {
  if (!text) return [];
  if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
    const segmenter = new Intl.Segmenter(locale, { granularity: "grapheme" });
    return Array.from(segmenter.segment(text), (part) => part.segment);
  }
  return [text];
}
