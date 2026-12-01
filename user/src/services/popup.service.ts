import { apiGet } from "@/lib/api-client";
import type { Popup } from "@/types";

/**
 * Fetch the active popup for website display
 */
export async function getActivePopup(): Promise<Popup | null> {
  return apiGet<Popup | null>("/popup/active");
}
