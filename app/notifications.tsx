"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createBrowserAuthClient } from "@/lib/supabase/browser";

export default function Notifications({ initial }: { initial: number }) {
  const path = usePathname();
  const router = useRouter();
  useEffect(() => {
    const client = createBrowserAuthClient();
    let cancelled = false;
    async function refresh() {
      if (document.hidden) return;
      const { data, error } = await client.rpc("pending_notifications");
      if (!cancelled && !error && data !== initial) router.refresh();
    }
    void refresh();
    const timer = window.setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [path, initial, router]);
  return <span role="status">{initial > 0 && <span className="notification-count">
    {initial}<span className="sr-only"> pending friend requests and invitations</span>
  </span>}</span>;
}
