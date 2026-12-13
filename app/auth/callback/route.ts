import { NextResponse, type NextRequest } from "next/server";
import { createAuthClient } from "@/lib/supabase/server";
import { continueTo, returnPath } from "@/lib/return-path";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const destination = returnPath(request.cookies.get("sq-return")?.value);
  let target = continueTo("/login", destination) + "&error=callback";
  if (code) {
    const supabase = await createAuthClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user) target = destination;
  }
  const response = NextResponse.redirect(new URL(target, request.url));
  response.cookies.set("sq-return", "", { path: "/auth/callback", maxAge: 0 });
  return response;
}
