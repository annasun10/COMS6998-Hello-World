/** Split sequential numbered steps, including older plans stored on one line. */
export function splitQuestPlan(plan: string): string[] {
  const text = plan.trim();
  if (!text) return [];
  const markers = [...text.matchAll(/(?:^|\s)(\d{1,2})[.)]\s+/g)];
  if (markers.length >= 2 && markers.every((marker, index) => Number(marker[1]) === index + 1)) {
    const intro = text.slice(0, markers[0].index).trim();
    const steps = markers.map((marker, index) => text.slice(
      marker.index! + marker[0].length,
      markers[index + 1]?.index ?? text.length,
    ).trim());
    if (steps.every(Boolean)) {
      if (intro) steps[0] = `${intro}\n\n${steps[0]}`;
      return steps;
    }
  }
  return text.split(/\n\s*\n/).map(part => part.trim()).filter(Boolean);
}

/** New plans name the stop before an em dash. Older plans use prose. */
export function describeStop(step: string) {
  const separator = step.indexOf(" — ");
  if (separator > 0 && separator <= 150) {
    return { place: step.slice(0, separator), description: step.slice(separator + 3) };
  }
  // Suggest the first multi-word proper name. Leave ambiguous stops for manual entry.
  const match = step.match(/\b(?:at|from|into|to|of|through|inside|near|in|the) (?:the |original )*([A-Z][\w’'-]*(?: (?:& |of (?:the )?)?[A-Z0-9][\w’'-]*)+)/);
  return { place: match?.[1]?.slice(0, 150) ?? "", description: step };
}
