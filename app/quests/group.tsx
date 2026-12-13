"use client";

import { useState } from "react";
import { budgets } from "@/lib/quest-validation";

function Companion({ number }: { number: number }) {
  const [interest, setInterest] = useState("");
  const [budget, setBudget] = useState<string>(budgets[0]);
  return <div className="grid min-w-0 gap-3 rounded-xl bg-white p-3">
    <label>Companion {number} interests
      <input className="field" name="interest" placeholder="Street art, quiet cafés…" maxLength={100}
        required value={interest} onChange={event => setInterest(event.target.value)} />
    </label>
    <label>Budget
      <select className="field" name="limit" value={budget} onChange={event => setBudget(event.target.value)}>
        {budgets.map(b => <option key={b}>{b}</option>)}
      </select>
    </label>
  </div>;
}

export default function Group({ disabled }: { disabled: boolean }) {
  const [count, setCount] = useState(0);
  return <fieldset disabled={disabled} className="grid min-w-0 gap-3">
    <legend className="mb-2 font-semibold">Going together?</legend>
    {Array.from({ length: count }, (_, index) => <Companion key={index} number={index + 1} />)}
    <div className="flex flex-wrap gap-2">
      {count < 5 && <button type="button" className="vote-button" onClick={() => setCount(count + 1)}>+ Add companion</button>}
      {count > 0 && <button type="button" className="vote-button" onClick={() => setCount(count - 1)}>Remove last</button>}
    </div>
    {count > 0 && <p className="text-xs">Leave out names. We’ll combine interests and use the lowest spending limit for everyone.</p>}
  </fieldset>;
}
