const FORMAT = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" })

// "2025-02-18" becomes "Feb 18, 2025". The scraper stores "Unknown Date" when a page has none.
export function formatDate(date: string | undefined): string {
  return date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? FORMAT.format(new Date(date)) : "Date unknown"
}
