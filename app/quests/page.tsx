import { continueTo } from "@/lib/return-path";
import { gemScore } from "@/lib/adventure";
import PlanMarks from "./plan-marks";
import Library from "./library";
import { InviteFriend } from "../friends/invitation-controls";
import Image from "next/image";
import Link from "next/link";
import { createAuthClient } from "@/lib/supabase/server";
import QuestPlan from "./quest-plan";
import FeedFilters from "./feed-filters";
import { Generator, ShareButton, VoteButtons } from "./quest-controls";
import { boroughForLocation, boroughs as cityBoroughs } from "@/lib/quest-validation";
import { hasNames } from "@/lib/profile";
type Plan = { id: string; title: string; caption: string; plan: string; neighborhood: string; mood: string; created_at: string };
type Quest = Plan & { upvotes: number; downvotes: number };
function PlanCard({ plan, tools, children }: { plan: Plan; tools: React.ReactNode; children?: React.ReactNode }) {
  return <li className="quest-card">
    <div className="quest-card-content">
      <div className="quest-card-tags">
        <span className="quest-tag" data-borough={plan.neighborhood}>{plan.neighborhood}</span>
        <span className="quest-tag" data-mood={plan.mood}>{plan.mood}</span>
      </div>
      <h3 className="mt-5 text-2xl font-semibold tracking-tight">{plan.title}</h3>
      <p className="mt-3 text-lg leading-relaxed">{plan.caption}</p>
      <QuestPlan plan={plan.plan} />
      {tools}
      {children}
      <div className="mt-5"><Link className="vote-button mb-3" href={`/quests/${plan.id}`} prefetch={false}>Map & details ↗</Link> <Link className="vote-button mb-3" href={`/quests?remix=${plan.id}#create`} prefetch={false}>Remix</Link><ShareButton id={plan.id} title={plan.title} caption={plan.caption} /></div>
    </div>
  </li>;
}
export const metadata = { title: "Explore NYC plans" };

export default async function Quests({ searchParams }: { searchParams: Promise<{ remix?: string; sort?: string; neighborhood?: string; mood?: string; q?: string | string[] }> }) {
  const params = await searchParams;
  const supabase = await createAuthClient();
  const { data: { user } } = await supabase.auth.getUser();
  const [{ data: feed, error }, profileResult, votesResult, myPlansResult, friendsResult, invitationsResult, marksResult, source] = await Promise.all([
    supabase.rpc("quest_feed"),
    user ? supabase.from("profiles").select("first_name,last_name").eq("id", user.id).maybeSingle() : Promise.resolve({ data: null, error: null }),
    user ? supabase.from("quest_votes").select("quest_id,value").eq("user_id", user.id) : Promise.resolve({ data: [], error: null }),
    user ? supabase.from("quests").select("id,title,caption,plan,neighborhood,mood,created_at").eq("creator_id", user.id).order("created_at", { ascending: false }) : Promise.resolve({ data: [], error: null }),
    user ? supabase.rpc("friend_people", { search_name: "" }) : Promise.resolve({ data: [], error: null }),
    user ? supabase.rpc("my_plan_invitations") : Promise.resolve({ data: [], error: null }),
    user ? supabase.from("plan_marks")
      .select("kind,plan:quests(id,title,caption,plan,neighborhood,mood,created_at)")
      .eq("user_id", user.id).order("created_at", { ascending: false })
      .returns<{ kind: "saved" | "completed"; plan: Plan }[]>()
      : Promise.resolve({ data: [], error: null }),
    typeof params.remix === "string" && /^[a-f0-9-]{36}$/i.test(params.remix)
      ? supabase.from("quests").select("id,title,neighborhood,mood").eq("id", params.remix).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const remix = source.data ? { ...source.data, neighborhood: boroughForLocation(source.data.neighborhood) } : undefined;
  if (error) console.error("Quest feed failed:", error.code);
  if (myPlansResult.error) console.error("My plans failed:", myPlansResult.error.code);
  if (friendsResult.error) console.error("Plan invite friends failed:", friendsResult.error.code);
  const connections: { id: string; name: string; relationship: string }[] = friendsResult.data ?? [];
  const friends = connections.filter(person => person.relationship === "friend");
  if (invitationsResult.error) console.error("Plan invite status failed:", invitationsResult.error.code);
  const invitations: { plan_id: string; recipient_id: string; incoming: boolean }[] = invitationsResult.data ?? [];
  const invitedByPlan = new Map<string, string[]>();
  for (const invitation of invitations) {
    if (invitation.incoming) continue;
    const recipients = invitedByPlan.get(invitation.plan_id) ?? [];
    recipients.push(invitation.recipient_id);
    invitedByPlan.set(invitation.plan_id, recipients);
  }
  const myPlans = (myPlansResult.data || []).map(plan => ({ ...plan, neighborhood: boroughForLocation(plan.neighborhood) }));
  const complete = profileResult.data && hasNames(profileResult.data);
  const votes = new Map((votesResult.data || []).map(v => [v.quest_id, v.value]));
  const allQuests = ((feed || []) as Quest[]).map(q => ({ ...q, neighborhood: boroughForLocation(q.neighborhood) }));
  const boroughs = [...new Set([...cityBoroughs, ...allQuests.map(q => q.neighborhood)])];
  const moods = [...new Set(allQuests.map(q => q.mood))];
  const neighborhood = params.neighborhood && boroughs.includes(params.neighborhood) ? params.neighborhood : "";
  const mood = params.mood && moods.includes(params.mood) ? params.mood : "";
  const search = typeof params.q === "string" ? params.q.trim() : "";
  const terms = search.toLowerCase().split(/\s+/).filter(Boolean);
  const quests = allQuests.filter(q => {
    if (neighborhood && q.neighborhood !== neighborhood) return false;
    if (mood && q.mood !== mood) return false;
    if (!terms.length) return true;
    const searchableText = [q.title, q.caption, q.plan, q.neighborhood, q.mood].join(" ").toLowerCase();
    return terms.every(term => searchableText.includes(term));
  });
  const generatorPath = remix ? `/quests?remix=${remix.id}#create` : "/quests#create";
  const filterQuery = new URLSearchParams();
  if (remix) filterQuery.set("remix", remix.id);
  const clearQuery = new URLSearchParams(filterQuery);
  if (params.sort === "top") clearQuery.set("sort", "top");
  const clearHref = clearQuery.size ? `/quests?${clearQuery}#feed` : "/quests#feed";
  if (neighborhood) filterQuery.set("neighborhood", neighborhood);
  if (mood) filterQuery.set("mood", mood);
  if (search) filterQuery.set("q", search);
  const newHref = filterQuery.size ? `/quests?${filterQuery}#feed` : "/quests#feed";
  filterQuery.set("sort", "top");
  const topHref = `/quests?${filterQuery}#feed`;
  if (params.sort === "top") quests.sort((a,b) => (b.upvotes - b.downvotes) - (a.upvotes - a.downvotes) || b.created_at.localeCompare(a.created_at));
  const saved: Plan[] = [];
  const completed: Plan[] = [];
  for (const { kind, plan } of marksResult.data ?? []) {
    const collection = kind === "saved" ? saved : completed;
    collection.push({ ...plan, neighborhood: boroughForLocation(plan.neighborhood) });
  }
  const savedIds = new Set(saved.map(plan => plan.id));
  const completedIds = new Set(completed.map(plan => plan.id));

  function planTools(planId: string) {
    if (!user) return null;
    return <>
      {friendInvite(planId)}
      {!marksResult.error && <PlanMarks id={planId} saved={savedIds.has(planId)} completed={completedIds.has(planId)} />}
    </>;
  }

  function friendInvite(planId: string) {
    if (!user) return null;
    return friendsResult.error || invitationsResult.error
      ? <p className="mt-3 text-sm">Friend invitations are temporarily unavailable.</p>
      : <InviteFriend planId={planId} friends={friends} invitedIds={invitedByPlan.get(planId) ?? []} />;
  }

  return <main id="main" tabIndex={-1} className="quest-shell">
    <header className="quest-hero">
      <div className="hero-copy"><p className="hero-sticker">NYC has plans for you</p><h1>Find your next<span>NYC story.</span></h1><p className="hero-description">Tell us where you want to go and how you want to feel. We’ll dream up a one-of-a-kind day in the city.</p><a className="button hero-cta" href="#create">Find me something to do <span aria-hidden="true">→</span></a></div>
      <div className="hero-photo"><div className="hero-photo-backdrop" /><Image fill sizes="(max-width: 550px) 90vw, (max-width: 800px) 480px, (max-width: 1200px) 45vw, 520px" loading="eager" src="https://images.unsplash.com/photo-1665399319700-90b454c69d1e?auto=format&fit=crop&w=1000&q=85" alt="A lively New York City neighborhood street" fetchPriority="high" /><div className="hero-photo-note"><p>Today’s energy</p><strong>Go somewhere new.</strong></div></div>
    </header>
    <section id="create" className="generator-section" aria-labelledby="generator-title">
      {params.remix && !remix && <p role="alert" className="mx-auto mb-6 max-w-5xl">We couldn’t load the original plan. You can still create a new one below.</p>}
      <div className="generator-layout"><div className="generator-intro"><p className="eyebrow">Your personal idea machine</p><h2 id="generator-title">What are you in the mood for?</h2><p>Pick your borough and your mood. We’ll handle the overthinking.</p></div>{profileResult.error ? <p role="alert" className="quest-generator">We couldn’t load your profile. Reload to try again.</p> : user && complete ? <Generator key={remix?.id} remix={remix} /> : <div className="quest-generator"><h3 className="text-2xl font-bold">Your city. Your kind of afternoon.</h3><p className="text-zinc-600">{user ? "Finish your profile to generate ideas and vote." : "Browse freely. Sign in with Google to make an AI side quest and cast your vote."}</p><div className="generator-preview" aria-hidden="true"><div><span>Borough</span><strong>Somewhere new ↗</strong></div><div><span>Mood</span><strong>Your kind of day ✦</strong></div></div><Link className="button" href={continueTo(user ? "/profile/edit" : "/login", generatorPath)}>{user ? "Complete profile" : "Sign in to create & vote"}<span aria-hidden="true">→</span></Link></div>}</div></section>
    <section id="feed" className={user ? "feed-with-my-plans" : undefined} aria-labelledby="feed-title"><div className="feed-heading"><div><p className="eyebrow">Fresh from the five boroughs</p><h2 id="feed-title" className="feed-title">Community ideas</h2></div><div className="feed-sorting"><Link aria-current={params.sort !== "top" ? "page" : undefined} href={newHref}>New</Link><Link aria-current={params.sort === "top" ? "page" : undefined} href={topHref}>Top rated</Link></div></div>
    <p className="feed-description">Real ideas generated by curious New Yorkers. Hidden gem scores favor plans with a high share of positive votes and few total votes. They measure discovery here, not venue crowds.</p>
    <FeedFilters remix={remix?.id} boroughs={boroughs} moods={moods} neighborhood={neighborhood} mood={mood} search={search} sort={params.sort} />
    {!error && <div className="mb-5 flex flex-wrap items-center gap-4 text-sm">
      <p role="status">{quests.length} {quests.length === 1 ? "plan" : "plans"} found</p>
      {(search || neighborhood || mood) && <Link className="font-semibold underline" href={clearHref}>Clear all filters</Link>}
    </div>}
    {error ? <div role="alert" className="panel"><h3 className="font-semibold">The feed is taking a breather.</h3><p className="mt-2">We couldn’t load the ideas. Please try again in a moment.</p><a href={params.sort === "top" ? topHref : newHref} className="mt-4 inline-block underline">Try again</a></div> : quests.length === 0 ? <div className="panel"><h3 className="text-xl font-semibold">{allQuests.length ? "No matching plans." : "Be the first to make a move."}</h3><p className="mt-2 text-zinc-600">{allQuests.length ? "Try a different search or change the filters." : "Generate an adventure above. It’ll appear here for the community to rate."}</p></div> : <ul className="quest-grid">{quests.map(q => <PlanCard key={q.id} plan={q} tools={planTools(q.id)}>
      <div id={`vote-${q.id}`} className="mt-6 scroll-mt-40 border-t border-zinc-200 pt-4"><p className="mb-3 text-sm text-zinc-600">{q.upvotes > 0 && <span className="block mb-2 font-semibold text-pink-800">◇ Hidden gem · {gemScore(q.upvotes,q.downvotes)}/100</span>}{q.upvotes} would go · {q.downvotes} would pass</p>{!user ? <Link className="text-sm font-semibold underline" href={continueTo("/login", `/quests#vote-${q.id}`)}>Sign in to vote</Link>  : profileResult.error || votesResult.error ? <p className="text-sm">Voting is temporarily unavailable.</p> : !complete ? <Link className="text-sm underline" href={continueTo("/profile/edit", `/quests#vote-${q.id}`)}>Complete your profile to vote</Link> : <VoteButtons id={q.id} voted={votes.get(q.id)} />}</div>
    </PlanCard>)}</ul>}
    <p className="mt-6 text-xs text-zinc-500">Search and filters cover the latest 60 ideas. Top rated ranks these by “Would go” minus “Pass.” One vote per account per idea, including your own. You can change your vote anytime.</p></section>
    {user && <section id="my-plans" aria-labelledby="my-plans-title">
      <h2 id="my-plans-title" className="feed-title">My plans</h2>
      <div className="flex flex-wrap gap-3"><Link className="button" href="/quests/memories">My memories →</Link><Link className="button" href="/quests/passport">NYC passport · Map, badges & weekly challenge ↗</Link></div>
      <Library collections={[
        myPlansResult.error ? null : myPlans,
        marksResult.error ? null : saved,
        marksResult.error ? null : completed,
      ].map(plans => plans?.map(plan =>
        <PlanCard key={plan.id} plan={plan} tools={planTools(plan.id)} />
      ) ?? null)} />
    </section>}
  <footer className="site-footer"><span>Sidequest NYC</span><span>Made for wandering.</span></footer></main>;
}
