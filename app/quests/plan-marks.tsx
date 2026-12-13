"use client";

import { useActionState } from "react";
import { updateMark } from "./library-actions";

export default function PlanMarks({ id, saved, completed }: {
  id: string;
  saved: boolean;
  completed: boolean;
}) {
  const [error, action, pending] = useActionState(updateMark, "");
  return <form action={action} className="mt-4" aria-busy={pending}>
    <input type="hidden" name="plan" value={id} />
    <div className="flex flex-wrap gap-2">
      <button className="vote-button" disabled={pending} name="mark" value={saved ? "saved:remove" : "saved:add"}
        aria-pressed={saved} aria-label="Save plan">{saved ? "♥ Saved" : "♡ Save"}</button>
      <button className="vote-button" disabled={pending} name="mark" value={completed ? "completed:remove" : "completed:add"}
        aria-pressed={completed} aria-label="Mark completed">{completed ? "✓ Completed" : "Mark complete"}</button>
    </div>
    {pending && <p role="status" className="mt-2 text-sm">Updating…</p>}
    {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
  </form>;
}
