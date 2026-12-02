"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

type Brand = { name: string; tagline: string; logo: string | null };

export default function LoginForm({ brand }: { brand: Brand }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed");
      router.replace("/");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <ThemeToggle className="login-theme" />
      <form className="login-card" onSubmit={submit}>
        <div className="brand">
          {brand.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="logo-img logo-img-lg" src={brand.logo} alt="" />
          ) : (
            <b className="logo-orb" aria-hidden />
          )}
          <div>
            <div className="brand-name">{brand.name}</div>
            <div className="brand-sub">{brand.tagline}</div>
          </div>
        </div>
        <h1 className="login-title">Welcome back</h1>
        <p className="page-desc" style={{ margin: "2px 0 20px" }}>Sign in to edit the portfolio.</p>
        {error && <div className="status error">{error}</div>}
        <div className="grid">
          <label className="field">
            <span className="label">Email</span>
            <input className="input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="field">
            <span className="label">Password</span>
            <input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <button className="btn btn-primary btn-lg" type="submit" disabled={busy}>
            <LogIn size={16} /> {busy ? "Signing in…" : "Sign in"}
          </button>
        </div>
      </form>
    </div>
  );
}
