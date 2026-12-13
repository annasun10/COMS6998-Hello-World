"use server";
import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { createAuthClient } from "@/lib/supabase/server";
import { supabaseConfig } from "@/lib/supabase/config";
import { generateQuest } from "@/lib/gemini";
import { nycWeather } from "@/lib/weather";
import { budgets, groupPreferences, validatePreferences } from "@/lib/quest-validation";
import { systemPrompt, withQuestGlossary } from "@/lib/quest-prompt";
export type ActionState = { error?: string; success?: string; vote?: number; id?: string };
export async function createQuest(_previous: ActionState, form: FormData): Promise<ActionState> {
  const supabase = await createAuthClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to create a side quest." };
  let preferences;
  try { preferences = validatePreferences(form); } catch (error) { return { error: (error as Error).message }; }
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!process.env.GEMINI_API_KEY || !secret) return { error: "Generation is temporarily unavailable. Please come back soon." };
  const surprise = form.get("mode") === "surprise";
  let group;
  try { group = surprise ? [] : groupPreferences(form); }
  catch { return { error: "Enter interests and a budget for each companion." }; }
  const remix = surprise ? null : form.get("remix");
  let original;
  if (remix) {
    const { data } = await supabase.from("quests").select("plan").eq("id", String(remix)).maybeSingle();
    if (!data) return { error: "The original itinerary is unavailable." };
    original = data.plan;
  }
  const weather = form.has("weather") ? await nycWeather() : undefined;
  if (weather === null) return { error: "Weather is unavailable. Uncheck weather to generate without it." };
  const limits = [preferences.budget, ...group.map(member => member.limit)];
  const budget = budgets.slice(1).find(option => limits.includes(option)) ?? budgets[0];
  const input = { ...preferences, budget, group, weather };
  const prompt = JSON.stringify(input);
  if (prompt.length > 2000) return { error: "Shorten the group preferences and try again." };
  const admin = createClient(supabaseConfig().url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: terms, error: glossaryError } = await admin.from("terms")
    .select("term,definition,example")
    .order("term")
    .limit(24)
    .abortSignal(AbortSignal.timeout(2000));
  if (glossaryError) console.warn("Quest glossary unavailable:", glossaryError.code || "request failed");
  const system = withQuestGlossary(systemPrompt, terms ?? [], prompt);
  const { data: id, error: requestError } = await supabase.rpc("reserve_generation", { p_system: system, p_prompt: prompt });
  if (requestError) return { error: "Couldn’t start generation. Complete your profile and try again." };
  try {
    const generated = await generateQuest(system, original ? JSON.stringify({ ...input, original }) : prompt);
    const { error } = await admin.from("quests").insert({ id, creator_id: user.id, ...generated, neighborhood: preferences.borough, mood: preferences.mood });
    if (error) { console.error("Quest save failed:", error.code); return { error: "Couldn’t save your idea. Please try again later." }; }
  } catch (error) {
    return { error: error instanceof Error && error.name === "TimeoutError" ? "AI took too long. Try again later." : error instanceof Error ? error.message : "Generation failed. Please try again." };
  }
  revalidatePath("/quests");
  return { id, success: "Your side quest is live! Find it under My plans or in Community ideas." };
}
export async function voteQuest(_previous: ActionState, form: FormData): Promise<ActionState> {
  const supabase = await createAuthClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to vote." };
  const id = String(form.get("quest_id") || "");
  const value = Number(form.get("value"));
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) || ![-1,1].includes(value)) return { error: "Invalid vote." };
  const { error } = await supabase.rpc("cast_quest_vote", { p_quest_id: id, p_value: value });
  if (error) return { error: "Couldn’t save your vote. Check that your profile is complete and try again." };
  revalidatePath("/quests");
  return { success: "Vote saved.", vote: value };
}
