"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthCard } from "../../components/AuthCard";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (data: { email: string; password: string }) => {
    setLoading(true);
    setError("");

    try {
      // 1. Get CSRF token
      const csrfRes = await fetch("/api/auth/csrf");
      const { csrfToken } = await csrfRes.json();

      // 2. POST credentials to callback endpoint
      const body = new URLSearchParams();
      body.append("email", data.email);
      body.append("password", data.password);
      body.append("csrfToken", csrfToken);
      body.append("callbackUrl", callbackUrl);
      body.append("json", "true");

      const res = await fetch("/api/auth/callback/credentials", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });

      const result = await res.json();

      if (result.error) {
        setError(result.error === "CredentialsSignin" ? "Invalid email or password" : result.error);
        setLoading(false);
        return;
      }

      // 3. Success — refresh and redirect
      router.refresh();
      router.push(callbackUrl);
    } catch (e) {
      setError("An unexpected error occurred");
      setLoading(false);
    }
  };

  return (
    <AuthCard mode="login" onSubmit={handleSubmit} error={error} loading={loading} />
  );
}

export default function LoginPage() {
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
        <LoginForm />
      </Suspense>
    </div>
  );
}
