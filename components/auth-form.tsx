"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEPARTMENT_NAME } from "@/lib/constants";
import { createBrowserClient } from "@/lib/supabase/client";
import { safeErrorMessage } from "@/lib/utils";

const passwordRule = z
  .string()
  .min(12, "Use at least 12 characters")
  .regex(/[A-Z]/, "Add an uppercase letter")
  .regex(/[a-z]/, "Add a lowercase letter")
  .regex(/[0-9]/, "Add a number");
const loginSchema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});
const signupSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name").max(120),
    email: z.email("Enter a valid official email"),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9]{10,15}$/, "Enter a valid 10–15 digit phone number"),
    department: z.string().trim().min(2),
    password: passwordRule,
    confirmPassword: z.string(),
    privacy: z.literal(true, {
      error: "Please acknowledge the privacy notice",
    }),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });
const forgotSchema = z.object({ email: z.email("Enter a valid email") });
const resetSchema = z
  .object({ password: passwordRule, confirmPassword: z.string() })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

type Mode = "login" | "signup" | "forgot" | "reset";
type FormValues = {
  fullName: string;
  email: string;
  phone: string;
  department: string;
  password: string;
  confirmPassword: string;
  privacy: boolean;
};

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState<{
    tone: "error" | "success";
    text: string;
  } | null>(null);
  const schema =
    mode === "signup"
      ? signupSchema
      : mode === "forgot"
        ? forgotSchema
        : mode === "reset"
          ? resetSchema
          : loginSchema;
  const form = useForm<FormValues>({
    resolver: zodResolver(schema as any) as any,
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      department: DEPARTMENT_NAME,
      password: "",
      confirmPassword: "",
      privacy: false,
    },
  });

  async function onSubmit(values: FormValues) {
    setMessage(null);
    try {
      const supabase = createBrowserClient();
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: values.email,
          password: values.password,
        });
        if (error) throw error;
        router.replace(searchParams.get("next") || "/dashboard");
        router.refresh();
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email: values.email,
          password: values.password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/account/pending`,
            data: {
              full_name: values.fullName,
              phone: values.phone,
              department: values.department,
              privacy_acknowledged: true,
            },
          },
        });
        if (error) throw error;
        setMessage({
          tone: "success",
          text: "Account created. Check your email to verify your address; an administrator will then approve access.",
        });
        form.reset();
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(
          values.email,
          {
            redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
          },
        );
        if (error) throw error;
        setMessage({
          tone: "success",
          text: "If that account exists, a secure reset link has been sent.",
        });
      } else {
        const { error } = await supabase.auth.updateUser({
          password: values.password,
        });
        if (error) throw error;
        setMessage({
          tone: "success",
          text: "Password updated. You can continue to your dashboard.",
        });
        setTimeout(() => router.replace("/dashboard"), 900);
      }
    } catch (error) {
      setMessage({
        tone: "error",
        text: safeErrorMessage(
          error,
          error instanceof Error ? error.message : undefined,
        ),
      });
    }
  }

  const fieldError = (name: keyof FormValues) =>
    form.formState.errors[name]?.message?.toString();
  const title =
    mode === "login"
      ? "Faculty sign in"
      : mode === "signup"
        ? "Create faculty account"
        : mode === "forgot"
          ? "Reset your password"
          : "Choose a new password";
  const description =
    mode === "login"
      ? "Use your verified faculty account."
      : mode === "signup"
        ? "New accounts remain pending until approved."
        : mode === "forgot"
          ? "We’ll email a secure reset link."
          : "Use a strong password you do not reuse elsewhere.";

  return (
    <div className="card-surface w-full max-w-lg p-6 sm:p-8">
      <div className="lg:hidden">
        <Link href="/" className="font-bold text-[#102a4c]">
          AKGEC Attendance
        </Link>
      </div>
      <h1 className="mt-5 text-2xl font-bold tracking-tight text-[#102a4c]">
        {title}
      </h1>
      <p className="mt-1 text-sm text-slate-600">{description}</p>
      <form
        className="mt-6 space-y-4"
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
      >
        {mode === "signup" ? (
          <>
            <Field label="Full name" error={fieldError("fullName")}>
              <Input autoComplete="name" {...form.register("fullName")} />
            </Field>
            <Field label="Mobile phone" error={fieldError("phone")}>
              <Input
                inputMode="tel"
                autoComplete="tel"
                placeholder="e.g. +919876543210"
                {...form.register("phone")}
              />
            </Field>
            <Field
              label="College / department"
              error={fieldError("department")}
            >
              <Input {...form.register("department")} />
            </Field>
          </>
        ) : null}
        {mode !== "reset" ? (
          <Field label="Email address" error={fieldError("email")}>
            <Input
              type="email"
              autoComplete="email"
              {...form.register("email")}
            />
          </Field>
        ) : null}
        {mode !== "forgot" ? (
          <Field
            label={mode === "reset" ? "New password" : "Password"}
            error={fieldError("password")}
          >
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                className="pr-12"
                {...form.register("password")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-500"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
          </Field>
        ) : null}
        {mode === "signup" || mode === "reset" ? (
          <Field label="Confirm password" error={fieldError("confirmPassword")}>
            <Input
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              {...form.register("confirmPassword")}
            />
          </Field>
        ) : null}
        {mode === "signup" ? (
          <label className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 text-sm leading-5 text-slate-700">
            <input
              type="checkbox"
              className="mt-1 size-4"
              {...form.register("privacy")}
            />
            <span>
              I acknowledge that attendance and contact data is used only for
              authorized academic administration.
              {fieldError("privacy") ? (
                <span className="mt-1 block text-xs font-semibold text-red-700">
                  {fieldError("privacy")}
                </span>
              ) : null}
            </span>
          </label>
        ) : null}
        {message ? (
          <div
            role="status"
            className={`rounded-xl px-4 py-3 text-sm ${message.tone === "error" ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800"}`}
          >
            {message.text}
          </div>
        ) : null}
        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : null}
          {mode === "login"
            ? "Sign in"
            : mode === "signup"
              ? "Create account"
              : mode === "forgot"
                ? "Send reset link"
                : "Update password"}
        </Button>
      </form>
      <div className="mt-5 flex flex-wrap justify-between gap-2 text-sm">
        {mode === "login" ? (
          <>
            <Link
              href="/forgot-password"
              className="font-semibold text-blue-700 hover:underline"
            >
              Forgot password?
            </Link>
            <Link
              href="/signup"
              className="font-semibold text-blue-700 hover:underline"
            >
              Create account
            </Link>
          </>
        ) : (
          <Link
            href="/login"
            className="font-semibold text-blue-700 hover:underline"
          >
            Back to sign in
          </Link>
        )}
      </div>
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm font-semibold text-slate-800">
      <span className="mb-1.5 block">{label}</span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs font-semibold text-red-700">
          {error}
        </span>
      ) : null}
    </label>
  );
}
