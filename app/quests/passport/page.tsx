import { collectStamps } from "@/lib/stamps";
import styles from "./stamps.module.css";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createAuthClient } from "@/lib/supabase/server";
import { boroughForLocation, boroughs } from "@/lib/quest-validation";
import { nycWeek } from "@/lib/adventure";
import ExplorationMap from "./map";

export const metadata = { title: "My NYC passport" };

export default async function Passport() {
  const db = await createAuthClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login?next=/quests/passport");
  const [marks, memories] = await Promise.all([
    db.from("plan_marks").select("created_at,plan:quests(id,title,neighborhood)")
      .eq("user_id", user.id).eq("kind", "completed").order("created_at", { ascending: false })
      .returns<{ created_at: string; plan: { id: string; title: string; neighborhood: string } }[]>(),
    db.from("quest_memories").select("plan_id,neighborhood").eq("user_id", user.id),
  ]);
  if (marks.error) throw new Error("Couldn’t load your passport.");
  const stamps = new Map(memories.data?.map(m => [m.plan_id, String(m.neighborhood).trim()]));
  const visits = marks.data.map(({plan}) => ({
    id: plan.id, title: plan.title, borough: boroughForLocation(plan.neighborhood), stamp: stamps.get(plan.id) ?? "",
  }));
  const neighborhoods = collectStamps(visits);
  const week = nycWeek(new Date());
  const target = boroughs[week % boroughs.length];
  const done = marks.data.some(({created_at, plan}) =>
    nycWeek(new Date(created_at)) === week && boroughForLocation(plan.neighborhood) === target);
  const badges = [
    ["First outing", visits.length >= 1], ["Five adventures", visits.length >= 5],
    ["All five boroughs", new Set(visits.map(v => v.borough)).size === 5],
    ["Storyteller", visits.some(v => stamps.has(v.id))],
  ] as const;
  return <main id="main" tabIndex={-1} className="page-shell space-y-6">
    <Link href="/quests#my-plans" className="underline">← My plans</Link>
    <h1 className="page-title">My NYC passport</h1>
    <section className="rounded-3xl bg-[#39264a] p-6 text-white">
      <h2 className="text-xl font-bold">This week · {target}</h2>
      <p className="my-3">{done ? "✓ Challenge complete!" : `Complete one plan in ${target} before Monday (NYC time).`}</p>
      <Link className="underline" href={`/quests?neighborhood=${encodeURIComponent(target)}#feed`}>Browse ideas</Link>
    </section>
    <h2 className="text-2xl font-bold">Achievements</h2>
    <ul className="flex flex-wrap gap-2">{badges.map(([name, earned]) =>
      <li className={earned ? "rounded-full bg-pink-800 px-4 py-2 text-white" : "rounded-full bg-zinc-100 px-4 py-2"} key={name}>
        {earned ? "✓ " : "Locked · "}{name}
      </li>)}</ul>
    <ExplorationMap visits={visits} />
    <section id="stamps" className={styles.collection}>
      <h2 className="text-2xl font-bold">Neighborhood stamps · {neighborhoods.length}</h2>
      {memories.error ? <p>Memories unavailable.</p> : neighborhoods.length ? <>
        <p>Choose a stamp to open the memory from your latest completed plan there.</p>
        <ul className={styles.stamps}>
          {neighborhoods.map(({ id, stamp, borough, count }) =>
            <li key={id}>
              <Link href={`/quests/${id}#memory`} prefetch={false} data-borough={borough}>
                <span>{borough}</span>
                <strong>{stamp}</strong>
                <span>✦ {count} {count === 1 ? "visit" : "visits"} ✦</span>
              </Link>
            </li>)}
        </ul>
      </> : <p>Open a completed plan and save a neighborhood in your private memory to collect your first stamp.</p>}
    </section>
  </main>;
}
