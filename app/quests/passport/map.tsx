"use client";

import { useState } from "react";
import Link from "next/link";
import paths from "./boroughs.json";

export type Visit = { id: string; title: string; borough: string; stamp: string };

export default function ExplorationMap({ visits }: { visits: Visit[] }) {
  const [selected, select] = useState("");
  const visible = visits.filter(v => !selected || v.borough === selected);
  const visited = new Set(visits.map(v => v.borough));
  function toggle(name: string) { select(selected === name ? "" : name); }

  return <section className="panel grid gap-5 sm:grid-cols-2">
    <div>
      <h2 className="text-2xl font-bold">{visited.size} of 5 boroughs</h2>
      <svg viewBox="0 0 530 530" className="mt-4 w-full rounded-2xl bg-sky-50" aria-label="Completed adventures by borough">
        {Object.entries(paths).map(([name, path]) =>
          <path key={name} role="button" tabIndex={0} aria-label={name} aria-pressed={selected === name}
            className="cursor-pointer hover:opacity-75" stroke="white" strokeWidth="2"
            fill={selected === name ? "#39264a" : visited.has(name) ? "#bd226e" : "#c6bbd9"}
            onClick={() => toggle(name)} onKeyDown={event => {
              if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggle(name); }
            }} d={path}><title>{name}</title></path>)}
      </svg>
      <a className="text-xs underline" href="https://data.cityofnewyork.us/d/gthc-hcne">Simplified boundaries · NYC Open Data</a>
    </div>
    <div className="space-y-4">
      <p>Choose a borough to see your adventures. Choose it again to see them all.</p>
      <div className="flex flex-wrap gap-2">{Object.keys(paths).map(name =>
        <button key={name} className="vote-button" aria-pressed={selected === name} onClick={() => toggle(name)}>
          {visited.has(name) && "✓ "}{name}
        </button>)}</div>
      <p role="status">{visible.length} completed {selected && "in " + selected}</p>
      <ul className="space-y-3">{visible.map(v => <li key={v.id}>
        <Link className="underline" href={`/quests/${v.id}`}>{v.title}</Link>
        <p className="text-xs">{v.borough} {v.stamp && "· " + v.stamp}</p>
      </li>)}</ul>
    </div>
  </section>;
}
