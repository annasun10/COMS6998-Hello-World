"use client";
import { useActionState, useState } from "react";
import { type ActionState, createQuest, voteQuest } from "./actions";
import Link from "next/link";
import Group from "./group";
import IdeaSelect from "./idea-select";
import { moods, boroughs, budgets, durations } from "@/lib/quest-validation";
export function Generator({ remix }: { remix?: { id: string; title: string; neighborhood: string; mood: string } }) {
  const [weather, setWeather] = useState(false);
  const [idea, setIdea] = useState("");
  const [state, action, pending] = useActionState(async (previous: ActionState, form: FormData) => {
    if (form.get("mode") === "surprise") {
      for (const field of ["idea", "interest", "limit", "remix"]) form.delete(field);
    }
    const result = await createQuest(previous, form);
    if (result.success && form.get("mode") !== "surprise") setIdea("");
    return result;
  }, {});
  return <form action={action} className="quest-generator">
    <div><p className="eyebrow">Made for your mood</p><h2 className="text-2xl font-semibold">Turn “we should do something” into a plan.</h2><p className="mt-2 text-sm text-zinc-600">Food stops, city strolls, and a little imagination.</p></div>
    {remix && <div style={{
      display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px 20px",
      padding: "16px 18px", border: "1px solid #ecd8e8", borderRadius: 16, background: "white",
    }}>
      <div style={{ flex: "1 1 220px", minWidth: 0 }}>
        <p className="eyebrow" style={{ margin: "0 0 6px", letterSpacing: ".1em" }}>
          <span aria-hidden="true">✦</span> Remixing
        </p>
        <strong style={{ display: "block", lineHeight: 1.4, overflowWrap: "anywhere" }}>{remix.title}</strong>
      </div>
      <Link href="/quests#create" className="vote-button" aria-label="Cancel remix"
        style={{ gap: 8, minHeight: 42, flexShrink: 0 }}>
        <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>×</span> Cancel
      </Link>
      <input type="hidden" name="remix" value={remix.id} />
    </div>}
    <div className="grid gap-4 sm:grid-cols-2">
      <IdeaSelect name="borough" label="Borough" options={boroughs} initial={remix?.neighborhood} icon="↗" hint="Choose your corner of the city" disabled={pending} />
      <IdeaSelect name="mood" label="Mood" options={moods} initial={remix?.mood} icon="✦" hint="Set the energy for your adventure" disabled={pending} />
      <IdeaSelect name="budget" label="Budget per person" options={budgets} icon="$" hint="Excludes transit" disabled={pending} />
      <IdeaSelect name="duration" label="Time available" options={durations} icon="◷" hint="Includes travel between stops" disabled={pending} />
    </div>
    <Group disabled={pending} />
    <div>
      <label><input type="checkbox" name="weather" checked={weather} onChange={event => setWeather(event.target.checked)} disabled={pending} /> Adapt to current NYC weather</label>
      <p className="text-xs">Uses temperature and precipitation from <a className="underline" href="https://open-meteo.com/">Open-Meteo</a>.</p>
    </div>
    <label className="block font-medium">{remix ? "What would you change?" : "What are you in the mood for?"}<textarea name="idea" value={idea} onChange={event => setIdea(event.target.value)} required minLength={3} maxLength={300} rows={3} className="field" placeholder="A cozy afternoon with my roommate after a week of midterms…" disabled={pending} /><span className="mt-2 block text-xs font-normal text-zinc-600">Don’t include personal information. Your prompt goes to Google Gemini. Details you enter may appear in the public plan.</span></label>
    <button className="button" disabled={pending}>{pending ? "Dreaming up your side quest…" : "✦ Generate a side quest"}</button>
    <div className="text-center">
      <button className="vote-button" name="mode" value="surprise" formNoValidate disabled={pending}>⚄ Surprise me</button>
      <p className="mt-2 text-xs text-zinc-600">Generate a random public plan using your budget, time and weather choice. Ignores group and remix details.</p>
    </div>
    {state.error && <p role="alert" className="text-red-700">{state.error}</p>}{state.success && <p role="status" className="text-emerald-800">{state.success} <a className="underline" href={`/quests/${state.id}`}>Open itinerary</a></p>}
  </form>;
}
export function VoteButtons({ id, voted }: { id: string; voted?: number }) {
  const [state, action, pending] = useActionState(voteQuest, {});
  const selected = state.vote ?? voted;
  return <form action={action}><input type="hidden" name="quest_id" value={id} /><div className="flex flex-wrap gap-3"><button className="vote-button" name="value" value="1" aria-pressed={selected === 1} disabled={pending}>↑ Would go</button><button className="vote-button" name="value" value="-1" aria-pressed={selected === -1} disabled={pending}>↓ Pass</button></div>
    {pending ? <p role="status" className="mt-2 text-sm">Saving vote…</p> : selected && <p role="status" className="mt-2 text-xs text-zinc-600">You voted: {selected === 1 ? "Would go" : "Pass"}. You can change your vote anytime.</p>}
    {state.error && <p role="alert" className="mt-2 text-sm text-red-700">{state.error}</p>}
  </form>;
}
export function ShareButton({ id, title, caption }: { id: string; title: string; caption: string }) {
  const [message, setMessage] = useState("");
  const [fallback, setFallback] = useState("");
  async function share() {
    const url = `${window.location.origin}/quests/${id}`;
    try { await navigator.clipboard.writeText(`${title}\n${caption}\n${url}`); setFallback(""); setMessage("Copied!"); }
    catch { setFallback(url); setMessage("Copy this link to share the plan."); }
  }
  return <div><button type="button" onClick={share} className="text-sm underline underline-offset-4">Copy plan & link</button><span role="status" className="ml-2 text-xs">{message}</span>
    {fallback && <input className="field" readOnly aria-label="Shareable plan link" value={fallback} onFocus={event => event.target.select()} />}
  </div>;
}
