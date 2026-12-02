import type { ImageLoaderProps } from "next/image";

export default function imagekitLoader({ src, width, quality }: ImageLoaderProps): string {
  const q = quality || 80;

  if (src.startsWith("https://ik.imagekit.io/")) {
    const separator = src.includes("?") ? "&" : "?";
    return `${src}${separator}tr=w-${width},q-${q},f-auto`;
  }

  // Local static assets (/Logo-01.png, etc.) and external avatars (Google)
  return src;
}
