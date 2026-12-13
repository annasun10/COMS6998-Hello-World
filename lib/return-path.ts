// Only carry known app destinations through sign-in and profile setup.
const planId = "[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";
const planPath = new RegExp(`^/quests(?:/${planId}|\\?remix=${planId}#create|#vote-${planId})$`, "i");
const destinations = ["/profile", "/profile/edit", "/friends", "/quests/memories", "/quests/passport", "/quests#create", "/quests#my-plans"];

export function returnPath(value: unknown) {
  return typeof value === "string" && (destinations.includes(value) || planPath.test(value))
    ? value : "/quests#create";
}

export function continueTo(page: "/login" | "/profile/edit", destination: string) {
  return page + "?next=" + encodeURIComponent(returnPath(destination));
}
