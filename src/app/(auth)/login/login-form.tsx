"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { LockKeyhole, Loader2, LogIn, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/password-input";
import { INITIAL_ACTION_STATE } from "@/lib/form-state";

import { loginAction } from "./actions";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      size="lg"
      className="h-10 w-full rounded-full bg-linear-to-r from-blue-600 via-blue-500 to-indigo-600 text-base font-semibold text-white shadow-lg shadow-blue-500/30 transition-all duration-150 hover:from-blue-700 hover:via-blue-600 hover:to-indigo-700 hover:shadow-lg hover:shadow-blue-600/35 active:scale-[0.98] lg:h-[3.25rem] lg:rounded-xl lg:text-lg lg:[&_svg]:size-5"
      disabled={pending}
    >
      {pending ? (
        <>
          <Loader2 className="animate-spin" />
          Memeriksa...
        </>
      ) : (
        <>
          <LogIn />
          Masuk
        </>
      )}
    </Button>
  );
}

export function LoginForm({
  next,
  showDemo,
}: {
  next?: string;
  showDemo: boolean;
}) {
  const [state, formAction] = useActionState(
    loginAction,
    INITIAL_ACTION_STATE,
  );

  const usernameError = state.fieldErrors?.username?.[0];
  const passwordError = state.fieldErrors?.password?.[0];

  return (
    <div className="space-y-3 lg:space-y-4">
      <form action={formAction} className="space-y-2 lg:space-y-5" noValidate>
        {next ? <input type="hidden" name="next" value={next} /> : null}

        <div className="space-y-1 lg:space-y-1.5">
          <Label
            htmlFor="username"
            className="font-semibold text-blue-950 lg:text-[15px] lg:leading-[19px]"
          >
            Username
          </Label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-blue-500" />
            <Input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="cth. widya"
              defaultValue={state.values?.username ?? ""}
              required
              minLength={3}
              maxLength={20}
              aria-invalid={Boolean(usernameError)}
              className="h-10 rounded-full border-slate-200/80! bg-slate-50/80! pl-11 text-base transition-all hover:border-blue-300 focus-visible:border-blue-500! focus-visible:bg-white! focus-visible:ring-4 focus-visible:ring-blue-500/15 lg:h-[3.25rem] lg:rounded-lg lg:text-base"
            />
          </div>
          {usernameError ? (
            <p className="text-xs text-destructive">{usernameError}</p>
          ) : null}
        </div>

        <div className="space-y-1 lg:space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <Label
              htmlFor="password"
              className="font-semibold text-blue-950 lg:text-[15px] lg:leading-[19px]"
            >
              Password
            </Label>
            <span className="text-xs text-blue-600 lg:text-[13px]">
              Minimal 6 karakter
            </span>
          </div>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute top-1/2 left-3.5 z-10 size-5 -translate-y-1/2 text-blue-500" />
            <PasswordInput
              id="password"
              name="password"
              autoComplete="current-password"
              placeholder="Masukkan password"
              required
              maxLength={72}
              aria-invalid={Boolean(passwordError)}
              className="h-10 rounded-full border-slate-200/80! bg-slate-50/80! pl-11 pr-14 text-base transition-all hover:border-blue-300 focus-visible:border-blue-500! focus-visible:bg-white! focus-visible:ring-4 focus-visible:ring-blue-500/15 lg:h-[3.25rem] lg:rounded-lg lg:text-base"
            />
          </div>
          {passwordError ? (
            <p className="text-xs text-destructive">{passwordError}</p>
          ) : null}
        </div>

        {state.status === "error" && state.message ? (
          <div
            role="alert"
            className="rounded-xl border border-destructive/25 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
          >
            {state.message}
          </div>
        ) : null}

        <SubmitButton />
      </form>

      {showDemo ? (
        <div className="rounded-2xl border border-dashed border-blue-300/70 bg-linear-to-br from-blue-50 to-white p-3">
          <p className="text-xs font-semibold text-blue-900">Akun demo</p>
          <dl className="mt-2 grid gap-1 text-xs text-blue-700/80">
            <div className="flex justify-between gap-3">
              <dt>Siswa</dt>
              <dd className="font-mono text-foreground">fauzi / 123456</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Pembina</dt>
              <dd className="font-mono text-foreground">wuland / 123456</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Admin</dt>
              <dd className="font-mono text-foreground">admin / 123456</dd>
            </div>
            <p className="pt-1 text-[11px] leading-relaxed">
              Setelah login, Anda wajib membuat username dan password pribadi.
            </p>
          </dl>
        </div>
      ) : null}
    </div>
  );
}
