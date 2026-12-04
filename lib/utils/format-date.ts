const COLOMBO_TIME_ZONE = "Asia/Colombo";

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: COLOMBO_TIME_ZONE,
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: COLOMBO_TIME_ZONE,
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}

export function formatMonthYear(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: COLOMBO_TIME_ZONE,
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}
