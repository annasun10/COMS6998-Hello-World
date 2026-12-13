import { suggestedStamps } from "@/lib/stamps";
import styles from "./details.module.css";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createAuthClient } from "@/lib/supabase/server";
import { splitQuestPlan } from "@/lib/quest-plan";
import { boroughForLocation } from "@/lib/quest-validation";
import PlanMarks from "../plan-marks";
import { ShareButton } from "../quest-controls";
import RouteMap from "./route-map";
import Memory, { type Snapshot } from "./memory";

export const metadata = { title: "NYC itinerary" };

export default async function Itinerary({ params }: PageProps<"/quests/[id]">) {
  const { id } = await params;
  if (!/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id)) notFound();
  const db = await createAuthClient();
  const [{data: plan, error}, {data: {user}}] = await Promise.all([
    db.from("quests").select("title,caption,plan,neighborhood,mood").eq("id", id).maybeSingle(),
    db.auth.getUser(),
  ]);
  if (error) throw new Error("Unable to load itinerary.");
  if (!plan) notFound();
  const [marks, memory] = user ? await Promise.all([
    db.from("plan_marks").select("kind").eq("plan_id", id).eq("user_id", user.id),
    db.from("quest_memories").select("reflection,photo,neighborhood").eq("plan_id", id).eq("user_id", user.id).maybeSingle<Snapshot>(),
  ]) : [];
  const completed = !!marks?.data?.some(mark => mark.kind === "completed");
  const borough = boroughForLocation(plan.neighborhood);
  return <main id="main" tabIndex={-1} className={styles.page}>
    <Link href="/quests#feed" className={styles.back}>← Community ideas</Link>
    <header className={styles.header}>
      <div className="quest-card-tags">
        <span className="quest-tag" data-borough={borough}>{borough}</span>
        <span className="quest-tag" data-mood={plan.mood}>{plan.mood}</span>
      </div>
      <h1>{plan.title}</h1>
      <p>{plan.caption}</p>
      <div className={styles.actions}>
        {marks?.data && <PlanMarks id={id} saved={marks.data.some(mark => mark.kind === "saved")} completed={completed} />}
        <Link href={`/quests?remix=${id}#create`} className="vote-button">✦ Remix this plan</Link>
        <ShareButton id={id} title={plan.title} caption={plan.caption} />
      </div>
    </header>
    <RouteMap key={id} steps={splitQuestPlan(plan.plan)} borough={borough} />
    <div id="memory" className={styles.journal}>
    {user ? memory?.error || marks?.error ? <p>Private memories are unavailable.</p>
      : <Memory key={id} id={id} completed={completed} memory={memory?.data ?? null}
          suggestions={suggestedStamps(borough, [plan.neighborhood, plan.title, plan.plan, plan.caption].join(" "))} />
      : <Link className="button" href={`/login?next=/quests/${id}`}>Sign in to save this adventure</Link>}
    </div>
  </main>;
}
