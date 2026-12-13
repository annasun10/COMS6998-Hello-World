import Notifications from "./notifications";
import Link from "next/link";
import QuestSectionLink from "./quest-section-link";
import { createAuthClient } from "@/lib/supabase/server";
import { signOut } from "@/app/auth/actions";
export default async function Navigation() {
  const supabase = await createAuthClient();
  const { data } = await supabase.auth.getUser();
  const count = data.user ? (await supabase.rpc("pending_notifications")).data ?? 0 : 0;
  return <header className="site-header-sticky"><div className="site-header"><Link href="/quests" className="site-brand"><span className="brand-mark" aria-hidden="true">SQ</span><span>Sidequest</span></Link><nav aria-label="Main navigation" className="site-nav"><QuestSectionLink section="create">Make a plan</QuestSectionLink><QuestSectionLink section="feed">Community ideas</QuestSectionLink>{data.user && <><QuestSectionLink section="my-plans">My plans</QuestSectionLink><Link href="/friends">Friends<Notifications key={count} initial={count} /></Link></>}</nav><div className="account-nav">{data.user ? <><Link href="/profile" className="account-button">My profile</Link><form action={signOut}><button className="signout-button">Sign out</button></form></> : <Link href="/login" className="account-button">Sign in with Google</Link>}</div></div></header>;
}
