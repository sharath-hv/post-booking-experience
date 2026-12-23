/**
 * Locked pickup slot from the delivery-schedule climax turn.
 * Used on the schedule artifact card and the manage-booking car card
 * (schedule stage only).
 */

const PICKUP_DELIVERY_LINE_KEY = "pbe_locked_pickup_delivery_line_v1";

/** Card / menu line — day + time range only (period of day is implied). */
export function formatPickupDeliveryLine(day: string, timeRange: string): string {
  return `Pickup ${day} · ${timeRange}`;
}

export type LockedPickupSlot = {
  day: string;
  timeRange: string;
};

export function readLockedPickupDeliveryLine(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const value = sessionStorage.getItem(PICKUP_DELIVERY_LINE_KEY);
    return value != null && value.length > 0 ? value : null;
  } catch {
    return null;
  }
}

/** Day and window behind {@link readLockedPickupDeliveryLine}. */
/** "Sat 7 Jun" → "7 Jun", the Arrives pill form. */
export function pickupSlotArrivalShort(day: string): string {
  const match = day.trim().match(/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+(\d{1,2}\s+[A-Za-z]{3})$/i);
  return match?.[1] ?? day.trim();
}

export function readLockedPickupSlot(): LockedPickupSlot | null {
  const line = readLockedPickupDeliveryLine();
  if (line == null || !line.startsWith("Pickup ")) return null;
  const rest = line.slice("Pickup ".length);
  const sep = rest.indexOf(" · ");
  if (sep <= 0) return null;
  const day = rest.slice(0, sep);
  const timeRange = rest.slice(sep + " · ".length);
  if (day.length === 0 || timeRange.length === 0) return null;
  return { day, timeRange };
}

function notifyPickupSlotChanged(): void {
  window.dispatchEvent(new Event("pbe-pickup-slot"));
}

export function writeLockedPickupDeliveryLine(line: string): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(PICKUP_DELIVERY_LINE_KEY, line);
    notifyPickupSlotChanged();
  } catch {
    /* ignore quota / private mode */
  }
}

export function clearLockedPickupDeliveryLine(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(PICKUP_DELIVERY_LINE_KEY);
    notifyPickupSlotChanged();
  } catch {
    /* ignore */
  }
}
