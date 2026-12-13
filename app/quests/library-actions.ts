"use server";

import { revalidatePath } from "next/cache";
import { createAuthClient } from "@/lib/supabase/server";

export async function updateMark(_: string, form: FormData) {
  const plan = String(form.get("plan"));
  const [kind, operation] = String(form.get("mark")).split(":");
  if (!/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(plan)
    || !["saved", "completed"].includes(kind) || !["add", "remove"].includes(operation)) {
    return "Invalid plan or action.";
  }

  const client = await createAuthClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return "Sign in to update your plans.";

  const marks = client.from("plan_marks");
  const { error } = operation === "add"
    ? await marks.insert({ plan_id: plan, kind })
    : await marks.delete().match({ user_id: user.id, plan_id: plan, kind });
  if (error && error.code !== "23505") return "Couldn’t update your plans. Try again.";
  revalidatePath("/quests");
  revalidatePath(`/quests/${plan}`);
  revalidatePath("/friends");
  return "";
}
