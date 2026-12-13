"use client";

import { useActionState, useState } from "react";
import { createBrowserAuthClient } from "@/lib/supabase/browser";
import { useRouter } from "next/navigation";

export type Meeting = {
  plan_id: string;
  sender_id: string;
  recipient_id: string;
  local_time: string | null;
  available: boolean | null;
};

export default function Meetup({ meeting, incoming, accepted }: {
  meeting: Meeting; incoming: boolean; accepted: boolean;
}) {
  const router = useRouter();
  const [time, setTime] = useState(meeting.local_time ?? "");
  const [message, action, busy] = useActionState(async (_: string, form: FormData) => {
    const { error } = await createBrowserAuthClient().rpc("schedule_meetup", {
      p_plan: meeting.plan_id, host: meeting.sender_id,
      proposed: incoming ? meeting.local_time : form.get("time"),
      answer: incoming ? form.get("answer") === "yes" : null,
    });
    if (error) return "Choose a future NYC time or reload to check for changes.";
    router.refresh();
    return "Saved.";
  }, "");
  if (incoming && !meeting.local_time) return null;
  return <form action={action} className="mini-plan space-y-3 text-sm">
    {meeting.local_time && <p><strong>{meeting.local_time.replace("T", " ")} NYC time</strong> · {
      meeting.available === null ? "Awaiting response" : meeting.available ? "Time works" : "Needs another time"
    }</p>}
    {incoming ? accepted && <div className="flex flex-wrap gap-2">
      <button className="vote-button" name="answer" value="yes" disabled={busy}>Works for me</button>
      <button className="vote-button" name="answer" value="no" disabled={busy}>Can’t make it</button>
    </div> : <>
      <label>Suggest a time for everyone you invited to this plan (NYC)
        <input key={meeting.local_time} className="field" name="time" type="datetime-local" required value={time} disabled={busy} onChange={event => setTime(event.target.value)} />
      </label>
      <button className="vote-button" disabled={busy}>Propose time</button>
    </>}
    <span role="status" className="ml-2">{busy ? "Saving…" : message}</span>
  </form>;
}
