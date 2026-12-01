import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getImageUrl(path: string | null | undefined): string {
  if (!path) return '';
  
  // If it's a full URL and contains /uploads/, convert to proxy URL
  if (path.includes('/uploads/')) {
    const parts = path.split('/uploads/');
    const relativePath = parts[parts.length - 1];
    return `/api/proxy-image/uploads/${relativePath}`;
  }
  
  // If it's a full external URL, return as is
  if (path.startsWith('http')) return path;
  
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  
  // Return proxy URL
  return `/api/proxy-image/uploads/${cleanPath}`;
}
