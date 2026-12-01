/**
 * Utility to clean product descriptions for both UI display and SEO/Microdata.
 * Removes raw image file names (e.g. "bed 15 3.jpg"), extra file artifacts,
 * and fixes punctuation resulting from filename removals.
 */
export function cleanDescription(htmlOrText: string): string {
  if (!htmlOrText) return htmlOrText;

  // 1. Regex to catch image filename artifacts e.g. "bed 15 3.jpg", "product image bed 15 3.jpg", etc.
  const filenameRegex =
    /(src|href)=["'][^"']+["']|((?:as\s+beautifully\s+showcased\s+in\s+the\s+)?(?:product\s+image|image\s+file|image|file|photo)?\s*[\w\u4e00-\u9fa5\s-]+\.(?:jpg|jpeg|png|webp|gif))/gi;

  let cleaned = htmlOrText.replace(filenameRegex, (match, p1) => {
    if (p1) return match; // Preserve src="..." or href="..." inside HTML tags
    if (match.toLowerCase().includes("product image")) return "product image";
    if (match.toLowerCase().includes("image")) return "image";
    if (match.toLowerCase().includes("photo")) return "photo";
    return "";
  });

  // 2. Clean up spacing and punctuation glitches
  cleaned = cleaned.replace(/[ \t]+/g, " ");
  cleaned = cleaned.replace(new RegExp("\n\\s*\n", "g"), "\n\n");
  cleaned = cleaned.replace(/[ \t]+([.,!?;:])/g, "$1");
  cleaned = cleaned.replace(/in\s*\./gi, ".");
  cleaned = cleaned.replace(/in\s*,\s*/gi, ", ");

  return cleaned.trim();
}

/**
 * Convert HTML or raw text into clean plain text for meta tags / JSON-LD schema / OpenGraph
 */
export function toPlainTextDescription(htmlOrText: string): string {
  const cleaned = cleanDescription(htmlOrText);
  if (!cleaned) return "";

  // Strip HTML tags for meta tags and schema
  const plainText = cleaned
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/\n+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return plainText;
}
