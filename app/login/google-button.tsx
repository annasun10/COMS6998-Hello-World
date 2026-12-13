"use client";
import { useEffect, useState } from "react";
import { createBrowserAuthClient } from "@/lib/supabase/browser";
export default function GoogleButton({ destination }: { destination: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const restore = () => setBusy(false);
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);
  async function signIn() {
    setBusy(true); setError("");
    try {
      // Keep the OAuth callback URL fixed for the provider's redirect allowlist.
      document.cookie = `sq-return=${encodeURIComponent(destination)}; Path=/auth/callback; Max-Age=600; SameSite=Lax`;
      const { error } = await createBrowserAuthClient().auth.signInWithOAuth({
        provider: "google", options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
    } catch { setError("Couldn’t start Google sign-in. Please try again."); setBusy(false); }
  }
  return <><button className="button" onClick={signIn} disabled={busy}>{busy ? "Connecting…" : "Continue with Google"}</button>{error && <p role="alert" className="mt-4 text-red-600">{error}</p>}</>;
}
