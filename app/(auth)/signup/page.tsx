"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthCard } from "../../components/AuthCard";

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (data: { name?: string; email: string; password: string }) => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await res.json();

      if (!res.ok) {
        setError(result.error || "Failed to create account");
        setLoading(false);
        return;
      }

      // Auto-login after signup using direct API call
      const csrfRes = await fetch("/api/auth/csrf");
      const { csrfToken } = await csrfRes.json();

      const body = new URLSearchParams();
      body.append("email", data.email);
      body.append("password", data.password);
      body.append("csrfToken", csrfToken);
      body.append("callbackUrl", callbackUrl);
      body.append("json", "true");

      const signInRes = await fetch("/api/auth/callback/credentials", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });

      const signInResult = await signInRes.json();

      if (signInResult.error) {
        setError("Account created but sign-in failed. Please log in manually.");
        setLoading(false);
        return;
      }

      router.refresh();
      router.push(callbackUrl);
    } catch (e) {
      setError("An unexpected error occurred");
      setLoading(false);
    }
  };

  return (
    <AuthCard mode="signup" onSubmit={handleSubmit} error={error} loading={loading} />
  );
}

export default function SignupPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5 pointer-events-none" />
      <Suspense fallback={
        <div className="glass-panel rounded-2xl p-8 md:p-10">
          <div className="flex items-center justify-center">
            <span className="material-symbols-outlined animate-spin text-primary text-2xl">progress_activity</span>
          </div>
        </div>
      }>
        <SignupForm />
      </Suspense>
    </div>
  );
}
