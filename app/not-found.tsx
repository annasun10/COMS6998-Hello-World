import Link from "next/link";

export default function NotFound() {
  return <main id="main" tabIndex={-1} className="page-shell">
    <p className="eyebrow">404 · Sidequest NYC</p>
    <h1 className="page-title">We couldn’t find that page.</h1>
    <p className="my-6 text-zinc-600">Check the link or pick another adventure from the community.</p>
    <Link className="button" href="/quests#feed">Explore community ideas →</Link>
  </main>;
}
