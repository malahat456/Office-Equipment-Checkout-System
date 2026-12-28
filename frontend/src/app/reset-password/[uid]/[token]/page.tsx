
"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "motion/react";
import { confirmPasswordReset } from "@/lib/api";

import {
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

export default function ResetPasswordPage() {
  const params = useParams<{ uid: string; token: string }>();
  const router = useRouter();

  // Keep the Base64URL token unchanged.
  const uid = params.uid;
  const token = params.token;

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (loading) return;

    if (!uid || !token) {
      setError("Invalid password reset link. Please request a new one.");
      return;
    }

    // Base64URL tokens only contain these characters.
    if (!/^[A-Za-z0-9_-]+$/.test(token)) {
      setError(
        "The reset link appears to be corrupted. Please request a new one."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      // Send the encoded token unchanged to the backend.
      const result = await confirmPasswordReset(
        uid,
        token,
        password,
        confirmPassword
      );

      setSuccess(
        result.message ||
          "Password reset successfully. Please sign in."
      );

      setPassword("");
      setConfirmPassword("");

      // Redirect to login after successful reset.
      setTimeout(() => {
        router.replace("/");
      }, 1600);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Password reset failed. Please try again."
      );

    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page flex min-h-screen items-center justify-center p-5">
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 shadow-xl"
      >
        <div className="mb-6 flex items-center gap-3 text-indigo-600">
          <div className="rounded-xl bg-indigo-50 p-3">
            <ShieldCheck size={24} />
          </div>

          <span className="text-sm font-bold uppercase tracking-wider">
            EquipTrack Account Security
          </span>
        </div>

        <h1 className="text-2xl font-bold text-slate-900">
          Set a new password
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Choose a strong password for your account.
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <div>
            <label
              htmlFor="new-password"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              New password
            </label>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3">
              <LockKeyhole size={18} className="text-slate-400" />

              <input
                id="new-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
                autoComplete="new-password"
                className="w-full py-3 outline-none"
                placeholder="At least 8 characters"
              />

              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="confirm-password"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Confirm password
            </label>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3">
              <LockKeyhole size={18} className="text-slate-400" />

              <input
                id="confirm-password"
                type={showConfirm ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={8}
                required
                autoComplete="new-password"
                className="w-full py-3 outline-none"
                placeholder="Enter password again"
              />

              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label="Toggle confirmation visibility"
              >
                {showConfirm ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          {success && (
            <p role="status" className="text-sm text-emerald-700">
              {success}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="login-button flex w-full items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? "Updating..." : "Reset password"}

            {!loading && <ArrowRight size={18} />}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          <Link
            href="/"
            className="font-semibold text-indigo-600"
          >
            Back to sign in
          </Link>
        </p>
      </motion.section>
    </main>
  );
}
