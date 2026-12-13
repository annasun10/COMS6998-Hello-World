"use client";

import Link from "next/link";

export default function QuestSectionLink({ section, children }: {
  section: "create" | "feed" | "my-plans";
  children: string;
}) {
  const hash = `#${section}`;
  return <Link href={`/quests${hash}`} onNavigate={event => {
    if (window.location.pathname !== "/quests") return;
    const target = document.getElementById(section);
    if (!target) return;

    // Keep active filters and scroll even when the same link is clicked twice.
    event.preventDefault();
    if (window.location.hash !== hash) window.location.hash = hash;
    target.scrollIntoView({ block: "start" });
  }}>{children}</Link>;
}
