export async function nycWeather() {
  try {
    const response = await fetch("https://api.open-meteo.com/v1/forecast?latitude=40.71&longitude=-74.01&current=temperature_2m,precipitation&temperature_unit=fahrenheit", {
      signal: AbortSignal.timeout(4000), next: { revalidate: 900 },
    });
    if (!response.ok) return null;
    const { current } = await response.json();
    const { temperature_2m: temp, precipitation } = current;
    if (!Number.isFinite(temp) || !Number.isFinite(precipitation)) return null;
    return { fahrenheit: Math.round(temp), precipitation: precipitation > 0,
      preference: precipitation > 0 || temp < 40 || temp > 85 ? "Mostly indoors" : "Include outdoor stops" };
  } catch { return null; }
}
