export function mapsSearch(place: string, borough: string) {
  return "https://www.google.com/maps/search/?" + new URLSearchParams({
    api: "1", query: [place, borough, "NY"].filter(Boolean).join(", "),
  });
}

export function directions(stops: string[], borough: string) {
  const places = stops.map(s => s.trim()).filter(Boolean).map(s => s + ", " + borough + ", NY");
  if (places.length < 2) return null;
  const params = new URLSearchParams({ api: "1", origin: places[0], destination: places.at(-1)! });
  if (places.length > 2) params.set("waypoints", places.slice(1, -1).join("|"));
  return "https://www.google.com/maps/dir/?" + params;
}

// A discovery signal based on community votes, independent of venue popularity.
export function gemScore(up: number, down: number) {
  if (!up) return 0;
  return Math.round(100 * (up / (up + down)) * (10 / (10 + up + down)));
}

export function nycWeek(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York", year: "numeric", month: "numeric", day: "numeric",
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find(p => p.type === type)?.value);
  // 1970-01-05 was a Monday.
  return Math.floor((Date.UTC(get("year"), get("month") - 1, get("day")) / 86400000 - 4) / 7);
}
