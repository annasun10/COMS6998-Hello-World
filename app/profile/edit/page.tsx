import { hasNames, requireProfile } from "@/lib/profile";
import { returnPath } from "@/lib/return-path";
import ProfileForm from "../profile-form";
export const metadata = { title: "Edit profile" };

export default async function EditProfile({ searchParams }: PageProps<"/profile/edit">) {
  const { next } = await searchParams;
  const { supabase, user, profile } = await requireProfile(next ? returnPath(next) : "/profile/edit");
  let avatarUrl: string | null = null;
  if (profile.avatar_path) {
    const { data } = await supabase.storage.from("avatars").createSignedUrl(profile.avatar_path, 3600);
    avatarUrl = data?.signedUrl || null;
  }
  return <main id="main" tabIndex={-1} className="page-shell"><p className="eyebrow">Sidequest profile</p><h1 className="page-title">{hasNames(profile) ? "Edit Profile" : "Let’s get to know you."}</h1><p className="mt-4 mb-8 text-zinc-600 dark:text-zinc-400">{hasNames(profile) ? "Update your name and profile photo anytime." : "Add your first and last name to start creating side quests."}<span className="mt-2 block text-sm">Signed in as {user.email}</span></p><ProfileForm destination={next ? returnPath(next) : "/profile"} profile={profile} avatarUrl={avatarUrl} /></main>;
}
