"use client";

import { useEffect, useState, type ReactNode } from "react";

const labels = ["Created", "Saved", "Completed"];
const empty = [
  "Create your first plan to see it here.",
  "Tap Save on a plan to keep it here.",
  "Mark a plan complete after your adventure to track it here.",
];

export default function Library({ collections }: { collections: (ReactNode[] | null)[] }) {
  const [active, setActive] = useState(0);
  const plans = collections[active];

  // Cross-page navigation can resolve the hash before the library streams in.
  useEffect(() => {
    if (window.location.hash === "#my-plans") {
      document.getElementById("my-plans")?.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, []);

  return <>
    <div role="group" aria-label="My plan collections" className="flex flex-wrap gap-2">
      {labels.map((label, index) => <button key={label} className="vote-button"
        aria-pressed={active === index} onClick={() => setActive(index)}>
        {label} {collections[index]?.length}
      </button>)}
    </div>
    {!plans ? <p role="alert" className="panel">We couldn’t load these plans. Please try again later.</p>
      : plans.length ? <ul key={active} className="quest-grid" aria-label={labels[active]}>{plans}</ul>
      : <div className="panel" role="status">
        <p>{empty[active]}</p>
        <a className="mt-2 inline-block underline" href={active ? "#feed" : "#create"}>
          {active ? "Explore community ideas" : "Create a plan"}
        </a>
      </div>}
  </>;
}
