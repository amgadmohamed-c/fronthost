"use client";

import { Check, Circle, Mail, Ticket, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FocusEvent, type FormEvent, type ReactNode, type SyntheticEvent } from "react";
import { toast } from "sonner";
import { cn } from "@/shared/lib/cn";
import { Button, TextField } from "@/shared/ui";
import { useLogin, useRegister } from "../hooks/use-auth";
import { caretScreenX, useKeeper } from "./keeper-store";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type Errors = Partial<Record<"name" | "email" | "password" | "form", string>>;

/** Mascot wiring for text fields: lean in while typing and follow the caret. */
function useTypingProps() {
  const keeper = useKeeper();
  const track = (e: SyntheticEvent<HTMLInputElement>) => keeper.set({ typing: true, focusX: caretScreenX(e.currentTarget) });
  return {
    onFocus: track,
    onInput: track,
    onKeyUp: track,
    onClick: track,
    onBlur: () => keeper.set({ typing: false, focusX: null }),
  };
}

/** Password field + its show/hide toggle: gloves over the eyes while focused, peek while revealed. */
function PasswordGuard({ children }: { children: ReactNode }) {
  const keeper = useKeeper();
  const leave = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) keeper.set({ hiding: false });
  };
  return (
    <div onFocus={() => keeper.set({ hiding: true, typing: false, focusX: null })} onBlur={leave}>
      {children}
    </div>
  );
}

/** Submits through the bound auth repository (real API when configured, fixture keeper otherwise):
 *  validates locally, fires the keeper's catch (success) / let-in (fail) and routes to `/leagues`. */
function useAuthSubmit(message: string) {
  const router = useRouter();
  const keeper = useKeeper();
  const login = useLogin();
  const register = useRegister();
  const pending = login.isPending || register.isPending;

  const celebrate = () => {
    keeper.fire("success");
    toast.success(message);
    setTimeout(() => router.push("/leagues"), 900);
  };

  const failWith = (err: unknown, fallback: string): string => {
    keeper.fire("fail");
    return err instanceof Error && err.message ? err.message : fallback;
  };

  const submitLogin = async (email: string, password: string): Promise<string | undefined> => {
    try {
      await login.mutateAsync({ email, password });
    } catch (err) {
      return failWith(err, "That one went wide. Check your email and password.");
    }
    celebrate();
    return undefined;
  };

  const submitRegister = async (input: { email: string; password: string; displayName: string; inviteCode?: string }): Promise<string | undefined> => {
    try {
      await register.mutateAsync(input);
    } catch (err) {
      return failWith(err, "We couldn't create that account. Try another email.");
    }
    celebrate();
    return undefined;
  };

  return { pending, submitLogin, submitRegister, rejectLocally: () => keeper.fire("fail") };
}

export function LoginForm() {
  const [errors, setErrors] = useState<Errors>({});
  const { pending, submitLogin, rejectLocally } = useAuthSubmit("Welcome back to the league");
  const keeper = useKeeper();
  const typing = useTypingProps();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email") ?? "");
    const password = String(data.get("password") ?? "");
    const next: Errors = {};
    if (!EMAIL.test(email)) next.email = "Enter the email you signed up with.";
    if (!password) next.password = "Enter your password.";
    setErrors(next);
    if (Object.keys(next).length > 0) return rejectLocally();
    void submitLogin(email, password).then((message) => {
      if (message) setErrors({ form: message });
    });
  };

  return (
    <>
      <h1 className="text-[1.75rem] font-bold tracking-[-0.03em] sm:text-[2.25rem]">Back on the pitch</h1>
      <p className="mt-2 text-muted">Log in to manage your team before the deadline.</p>
      <form onSubmit={onSubmit} noValidate className="mt-7 space-y-5">
        {errors.form && (
          <p role="alert" className="rounded-control bg-danger/[0.07] px-3.5 py-3 text-sm font-medium text-danger">
            {errors.form}
          </p>
        )}
        <TextField name="email" type="email" label="Email" autoComplete="email" leadingIcon={<Mail />} placeholder="you@example.com" error={errors.email} {...typing} />
        <div>
          <PasswordGuard>
            <TextField
              name="password"
              type="password"
              label="Password"
              autoComplete="current-password"
              error={errors.password}
              onRevealChange={(peeking) => keeper.set({ peeking })}
            />
          </PasswordGuard>
          <div className="mt-2 text-right">
            <Link href="/forgot-password" className="text-sm font-medium text-muted underline-offset-4 hover:text-fg hover:underline">
              Forgot password?
            </Link>
          </div>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={pending}>
          {pending ? "Logging in…" : "Log in"}
        </Button>
      </form>
      <p className="mt-7 text-sm text-muted">
        New to Hoomies?{" "}
        <Link href="/register" className="font-semibold text-primary underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );
}

const RULES = [
  { label: "At least 8 characters", test: (v: string) => v.length >= 8 },
  { label: "One letter", test: (v: string) => /[a-z]/i.test(v) },
  { label: "One number", test: (v: string) => /\d/.test(v) },
];

export function RegisterForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [password, setPassword] = useState("");
  const { pending, submitRegister, rejectLocally } = useAuthSubmit("You're in. Pick your five.");
  const keeper = useKeeper();
  const typing = useTypingProps();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email") ?? "");
    const displayName = String(data.get("name") ?? "").trim();
    const inviteCode = String(data.get("invite") ?? "").trim();
    const next: Errors = {};
    if (displayName.length < 2) next.name = "Pick a display name your crew will recognise.";
    if (!EMAIL.test(email)) next.email = "Enter a valid email address.";
    if (!RULES.every((r) => r.test(password))) next.password = "Your password doesn't meet the rules yet.";
    setErrors(next);
    if (Object.keys(next).length > 0) return rejectLocally();
    void submitRegister({ email, password, displayName, inviteCode: inviteCode || undefined }).then((message) => {
      if (message) setErrors({ form: message });
    });
  };

  return (
    <>
      <h1 className="text-[1.75rem] font-bold tracking-[-0.03em] sm:text-[2.25rem]">Join the league</h1>
      <p className="mt-2 text-muted">One account for every league you play in.</p>
      <form onSubmit={onSubmit} noValidate className="mt-7 space-y-5">
        {errors.form && (
          <p role="alert" className="rounded-control bg-danger/[0.07] px-3.5 py-3 text-sm font-medium text-danger">
            {errors.form}
          </p>
        )}
        <TextField name="name" label="Display name" autoComplete="nickname" leadingIcon={<User />} placeholder="e.g. Eyad" error={errors.name} {...typing} />
        <TextField name="email" type="email" label="Email" autoComplete="email" leadingIcon={<Mail />} placeholder="you@example.com" error={errors.email} {...typing} />
        <PasswordGuard>
          <TextField
            name="password"
            type="password"
            label="Password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onRevealChange={(peeking) => keeper.set({ peeking })}
            error={errors.password}
            hint={
              <ul className="mt-1 grid gap-1 sm:grid-cols-3" aria-label="Password rules">
                {RULES.map((r) => {
                  const ok = r.test(password);
                  return (
                    <li key={r.label} className={cn("flex items-center gap-1.5 transition-colors duration-(--dur-quick)", ok ? "text-success-ink" : "text-muted")}>
                      {ok ? <Check aria-hidden className="size-3.5" /> : <Circle aria-hidden className="size-3" />}
                      {r.label}
                      <span className="sr-only">{ok ? "(met)" : "(not met)"}</span>
                    </li>
                  );
                })}
              </ul>
            }
          />
        </PasswordGuard>
        <TextField name="invite" label="Invite code (optional)" leadingIcon={<Ticket />} placeholder="HSL-4K2P" autoCapitalize="characters" {...typing} />
        <Button type="submit" size="lg" className="w-full" loading={pending}>
          {pending ? "Creating account…" : "Create account"}
        </Button>
      </form>
      <p className="mt-7 text-sm text-muted">
        Already playing?{" "}
        <Link href="/login" className="font-semibold text-primary underline-offset-4 hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}
