// Only suggest explicit names in the plan's borough. Manual entries are unrestricted.
const neighborhoods: Record<string, string> = {
  Manhattan: "Morningside Heights|Upper West Side|Upper East Side|East Harlem|West Harlem|Harlem|Washington Heights|Inwood|Hamilton Heights|Manhattanville|Yorkville|Midtown East|Midtown West|Midtown|Hell’s Kitchen|Chelsea|Flatiron|Gramercy|Murray Hill|Greenwich Village|West Village|East Village|Lower East Side|SoHo|NoHo|NoLIta|Little Italy|Chinatown|Tribeca|Financial District|Battery Park City|Lower Manhattan",
  Brooklyn: "Brooklyn Heights|DUMBO|Williamsburg|East Williamsburg|Greenpoint|Bushwick|Bedford-Stuyvesant|Bed-Stuy|Park Slope|Prospect Heights|Crown Heights|Fort Greene|Clinton Hill|Downtown Brooklyn|Boerum Hill|Carroll Gardens|Cobble Hill|Gowanus|Red Hook|Sunset Park|Bay Ridge|Coney Island|Brighton Beach|Flatbush|Bensonhurst|Ditmas Park|Windsor Terrace",
  Queens: "Long Island City|Astoria|Sunnyside|Woodside|Jackson Heights|Elmhurst|Corona|Flushing|Forest Hills|Ridgewood|Kew Gardens|Bayside|Rockaway Beach|Far Rockaway|Hunters Point|Rego Park",
  "The Bronx": "Mott Haven|Port Morris|Fordham|Belmont|Kingsbridge|Riverdale|City Island|Pelham Bay|Morris Park|Hunts Point|Woodlawn|Spuyten Duyvil",
  "Staten Island": "St. George|Tompkinsville|Stapleton|New Brighton|West Brighton|New Dorp|Tottenville|Great Kills|South Beach|Rosebank|Port Richmond",
};

function normalize(value: string) {
  return value.trim().toLowerCase().replaceAll("’", "'").replace(/\s+/g, " ");
}

export function suggestedStamps(borough: string, text: string) {
  const list = neighborhoods[borough];
  if (!list) return [];
  const names = list.split("|").sort((a, b) => b.length - a.length);
  const lookup = new Map(names.map(name => [normalize(name), name]));
  const pattern = new RegExp("\\b(" + [...lookup.keys()].join("|").replaceAll(".", "\\.") + ")\\b", "g");
  const matches = normalize(text).match(pattern) ?? [];
  return [...new Set(matches.map(name => lookup.get(name)!))];
}

type Visit = { id: string; borough: string; stamp: string };
export function collectStamps(visits: Visit[]) {
  const collection = new Map<string, Visit & { count: number }>();
  for (const visit of visits) {
    const name = normalize(visit.stamp);
    if (!name) continue;
    const key = visit.borough + ":" + name;
    const existing = collection.get(key);
    if (existing) existing.count++;
    else collection.set(key, { ...visit, count: 1 });
  }
  return [...collection.values()];
}
