"use client";

import { useState, type FormEvent } from "react";
import { getSession, signIn } from "next-auth/react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";

export default function LoginForm({ destination }: { destination: string }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setError("");
    setBusy(true);
    try {
      const result = await signIn("credentials", {
        username: String(fields.get("username")).trim(),
        password: fields.get("password"),
        redirect: false,
      });
      if (result?.error === "CredentialsSignin") {
        setError("Invalid username or password.");
        setBusy(false);
        return;
      }
      if (!result?.ok || result.error) throw new Error();
      const session = await getSession();
      if (!session) throw new Error();
      window.location.replace(session.user.role === "staff" ? "/staff" : destination);
    } catch {
      setError("Sign in is unavailable. Please try again.");
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <label>
        Username
        <input name="username" autoComplete="username" required placeholder="Enter your username" />
      </label>
      <div>
        <label htmlFor="password">Password</label>
        <div className="relative">
          <input
            name="password"
            id="password"
            autoComplete="current-password"
            type={visible ? "text" : "password"}
            required
            placeholder="Enter your password"
          />
          <button
            className="toggle-password"
            type="button"
            aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>
      </div>
      {error && (
        <p role="alert" className="notice failure">
          {error}
        </p>
      )}
      <button disabled={busy} className="btn btn-primary">
        {busy ? "Signing in…" : "Sign in"}
        <ArrowRight size={18} />
      </button>
    </form>
  );
}
