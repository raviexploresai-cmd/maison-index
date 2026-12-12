"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";

export function LoginForm({ next, siteUrl }: { next: string; siteUrl: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup" | "magic">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = supabaseBrowser();
    if (!sb) return setMsg({ ok: false, text: "Accounts are not configured on this deployment." });
    setBusy(true);
    setMsg(null);
    const origin = typeof window !== "undefined" ? window.location.origin : siteUrl;
    const redirect = `${origin}/auth/callback?next=${encodeURIComponent(next)}`;
    try {
      if (mode === "signin") {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push(next);
        router.refresh();
      } else if (mode === "signup") {
        const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: redirect } });
        if (error) throw error;
        if (data.session) {
          router.push(next);
          router.refresh();
        } else setMsg({ ok: true, text: "Check your inbox to confirm your email address, then sign in." });
      } else {
        const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect } });
        if (error) throw error;
        setMsg({ ok: true, text: "A sign-in link is on its way to your inbox." });
      }
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Sign-in failed." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="flex gap-2">
        {([
          ["signin", "Sign in"],
          ["signup", "Create account"],
          ["magic", "Email link"],
        ] as const).map(([m, l]) => (
          <button type="button" key={m} onClick={() => setMode(m)} className={`chip ${mode === m ? "chip-active" : ""}`}>
            {l}
          </button>
        ))}
      </div>
      <label className="block">
        <span className="label">Email</span>
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
      </label>
      {mode !== "magic" && (
        <label className="block">
          <span className="label">Password</span>
          <input type="password" required minLength={8} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} className="field" />
        </label>
      )}
      <button disabled={busy} className="btn-primary w-full">
        {mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send sign-in link"}
      </button>
      {msg && <p className={`text-sm ${msg.ok ? "text-verified" : "text-unconfirmed"}`} role="status">{msg.text}</p>}
    </form>
  );
}
