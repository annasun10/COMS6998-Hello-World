"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { createBrowserAuthClient } from "@/lib/supabase/browser";

export type Snapshot = { photo: string | null; reflection: string; neighborhood: string };

async function thumbnail(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10000000)
    throw new Error("Choose a JPG, PNG or WebP up to 10 MB.");
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 900 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const photo = canvas.toDataURL("image/jpeg", 0.75);
  if (photo.length > 600000) throw new Error("Try a smaller photo.");
  return photo;
}

export default function Memory({ id, memory: initial, completed, suggestions }: {
  id: string; memory: Snapshot | null; completed: boolean; suggestions: string[];
}) {
  const router = useRouter();
  const [memory, setMemory] = useState(initial);
  const [reflection, setReflection] = useState(initial?.reflection ?? "");
  const suggestion = suggestions.length === 1 ? suggestions[0] : "";
  const [stamp, setStamp] = useState(memory?.neighborhood ?? suggestion);
  const [busy, setBusy] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const [filename, setFilename] = useState("");
  function clearSelection() {
    if (photoInput.current) photoInput.current.value = "";
    setFilename("");
  }
  const [message, setMessage] = useState("");
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form, (event.nativeEvent as SubmitEvent).submitter);
    const deleting = data.get("operation") === "delete";
    if (deleting && !confirm("Delete this private memory and photo?")) return;
    setBusy(true);
    try {
      const db = createBrowserAuthClient();
      const file = data.get("photo");
      const photo = !deleting && file instanceof File && file.size ? await thumbnail(file)
        : data.has("remove") ? null : memory?.photo ?? null;
      const snapshot = { reflection: reflection.trim(), neighborhood: stamp.trim(), photo };
      if (!deleting && !snapshot.reflection && !snapshot.neighborhood && !photo) {
        throw new Error("Add a note, neighborhood or photo to save a memory.");
      }
      const { error } = deleting ? await db.from("quest_memories").delete().eq("plan_id", id)
        : await db.from("quest_memories").upsert({
          plan_id: id, ...snapshot,
        }, { onConflict: "user_id,plan_id" });
      if (error) throw new Error("Couldn’t update this memory. Check that the plan is completed.");
      setMemory(deleting ? null : snapshot);
      setReflection(deleting ? "" : snapshot.reflection);
      setStamp(deleting ? suggestion : stamp.trim());
      clearSelection();
      const remove = form.querySelector<HTMLInputElement>('input[name="remove"]');
      if (remove) remove.checked = false;
      router.refresh();
      setMessage(deleting ? "Memory deleted." : "Memory saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Couldn’t save this memory.");
    } finally { setBusy(false); }
  }
  return <section className="panel">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-2xl font-bold">Private memory</h2>
      <Link className="vote-button" href="/quests/memories">All my memories →</Link>
    </div>
    {!completed && <p>Mark this plan complete to add or edit a memory.</p>}
    {(completed || memory) && <form onSubmit={save} className="mt-4 space-y-4">
      {memory?.photo && <Image unoptimized src={memory.photo} width={900} height={900} className="h-auto w-full rounded-xl" alt="Your adventure" />}
      <fieldset disabled={busy || !completed} className="grid gap-4">
        <div>
          <label>Neighborhood stamp
            <input className="field" name="neighborhood" maxLength={80} value={stamp}
              placeholder="Enter a neighborhood" onChange={event => setStamp(event.target.value)} />
          </label>
          <p className="mt-2 text-sm text-zinc-600">
            {!memory && suggestion && stamp === suggestion && "Suggested from your itinerary. "}
            Save a neighborhood to collect a stamp in <Link className="underline" href="/quests/passport#stamps">your NYC passport</Link>.
          </p>
          {suggestions.some(name => name !== stamp) && <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-sm">From your itinerary</span>
            {suggestions.map(name => <button type="button" className="vote-button" key={name}
              aria-pressed={stamp === name} onClick={() => setStamp(name)}>{name}</button>)}
          </div>}
        </div>
        <label>What do you want to remember?<textarea className="field" name="reflection" maxLength={1500} value={reflection} onChange={event => setReflection(event.target.value)} /></label>
        <div className="min-w-0">
          <p>Photo</p>
          <div className="profile-photo-picker">
            <input ref={photoInput} hidden name="photo" type="file" accept="image/jpeg,image/png,image/webp"
              onChange={event => setFilename(event.target.files?.[0]?.name ?? "")} />
            <button type="button" className="button profile-photo-button" aria-describedby="memory-photo-help"
              onClick={() => photoInput.current?.click()}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4" />
              </svg>
              {memory?.photo ? "Replace photo" : "Choose photo"}
            </button>
            <span className="profile-photo-filename" role="status">
              {filename || (memory?.photo ? "No new file selected" : "No file selected")}
            </span>
            {filename && <button type="button" className="text-sm underline" onClick={clearSelection}>Clear selection</button>}
          </div>
          <p id="memory-photo-help" className="mt-2 text-sm text-zinc-600">JPG, PNG or WebP up to 10 MB. We save a smaller copy.</p>
        </div>
        {memory?.photo && !filename && <label><input type="checkbox" name="remove" /> Remove photo</label>}
        <button className="button">Save memory</button>
      </fieldset>
      {memory && <button name="operation" value="delete" className="underline" disabled={busy}>Delete memory</button>}
    </form>}
    <p role="status">{busy ? "Saving…" : message}</p>
  </section>;
}
