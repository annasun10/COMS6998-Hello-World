import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createAuthClient } from "@/lib/supabase/server";
import { boroughForLocation } from "@/lib/quest-validation";
import styles from "./memories.module.css";

export const metadata = { title: "My memories", robots: { index: false } };

type Memory = {
  plan_id: string;
  photo: string | null;
  neighborhood: string;
  reflection: string;
  plan: { title: string; neighborhood: string };
};

// Photos are stored inline, so fetch only one screenful of cards at a time.
const pageSize = 6;
const pageUrl = (page: number) => page === 1 ? "/quests/memories" : `/quests/memories?page=${page}`;

export default async function Memories({ searchParams }: PageProps<"/quests/memories">) {
  const db = await createAuthClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login?next=/quests/memories");

  const query = (await searchParams).page;
  const page = typeof query === "string" && /^[1-9]\d{0,7}$/.test(query) ? Number(query) : 1;
  const start = (page - 1) * pageSize;
  const { data, count, error } = await db.from("quest_memories")
    .select("plan_id,photo,neighborhood,reflection,plan:quests(title,neighborhood)", { count: "exact" })
    .eq("user_id", user.id)
    .order("plan_id")
    .range(start, start + pageSize - 1)
    .returns<Memory[]>();
  if (error) throw new Error("Couldn’t load your memories.");
  const total = count ?? data.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (page > pages) redirect(pageUrl(pages));

  return <main id="main" tabIndex={-1} className={styles.page}>
    <Link className="font-semibold underline" href="/quests#my-plans">← My plans</Link>
    <header className={styles.header}>
      <p className="eyebrow">Private journal</p>
      <h1 className="page-title">My memories</h1>
      <p className="mt-3 text-zinc-600">{total} {total === 1 ? "memory" : "memories"} · Only you can see these photos and notes.</p>
    </header>
    {total === 0 ? <section className="panel">
      <h2 className="text-2xl font-bold">Keep a little piece of your day.</h2>
      <p className="mt-3 mb-5">Open a plan, mark it complete, then save a photo, neighborhood or note under Private memory.</p>
      <Link className="button" href="/quests#my-plans">Browse my plans →</Link>
    </section> : <ul className={styles.gallery}>
      {data.map(memory => {
        const borough = boroughForLocation(memory.plan.neighborhood);
        const stamp = memory.neighborhood.trim();
        return <li key={memory.plan_id} className={styles.card}>
          {memory.photo && <Image unoptimized src={memory.photo} alt={`Memory from ${memory.plan.title}`}
            width={900} height={900} className={styles.photo} />}
          <div className={styles.body}>
            <div className="quest-card-tags">
              <span className="quest-tag" data-borough={borough}>{borough}</span>
              {stamp && stamp !== borough && <span className="quest-tag">{stamp}</span>}
            </div>
            <h2>{memory.plan.title}</h2>
            {memory.reflection.trim() && <p>{memory.reflection}</p>}
            <Link prefetch={false} href={`/quests/${memory.plan_id}#memory`}
              aria-label={`Open memory for ${memory.plan.title}`}>Open memory →</Link>
          </div>
        </li>;
      })}
    </ul>}
    {pages > 1 && <nav className={styles.paging} aria-label="Memory pages">
      {page > 1 && <Link prefetch={false} className="vote-button" href={pageUrl(page - 1)}>← Previous</Link>}
      <span>Page {page} of {pages}</span>
      {page < pages && <Link prefetch={false} className="vote-button" href={pageUrl(page + 1)}>Next →</Link>}
    </nav>}
  </main>;
}
