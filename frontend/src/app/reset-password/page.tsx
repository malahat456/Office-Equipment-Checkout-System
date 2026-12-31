
"use client";

import { Suspense, useState } from "react";
import type { FormEvent } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "motion/react";

import {
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  Package,
  ShieldCheck,
  KeyRound,
} from "lucide-react";

import { confirmPasswordReset } from "@/lib/api";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const uid = searchParams.get("uid") || "";
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!uid || !token) {
      setError("Invalid or expired password reset link.");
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
      const result = await confirmPasswordReset(
        uid,
        token,
        password,
        confirmPassword
      );

      setSuccess(
        result.message ||
        "Password reset successfully. Redirecting to sign in..."
      );

      setPassword("");
      setConfirmPassword("");

      setTimeout(() => {
        router.replace("/");
      }, 2000);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Password reset failed."
      );

    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <motion.section
        className="login-container"
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
      >
        <div className="login-left">
          <div className="brand">
            <div className="brand-icon">
              <Package size={25} />
            </div>

            <span>
              Equip<span className="brand-highlight">Track</span>
            </span>
          </div>

          <div className="welcome-text">
            <span className="eyebrow">ACCOUNT SECURITY</span>

            <h1>
              Secure your
              <br />
              account.
            </h1>

            <p>
              Create a strong new password to protect
              your account and continue managing
              your workplace equipment.
            </p>
          </div>

          <div className="feature-list">
            <div className="feature-item">
              <div className="feature-icon">
                <KeyRound size={20} />
              </div>

              <div>
                <h3>Strong Password</h3>
                <p>Choose a password that&apos;s hard to guess.</p>
              </div>
            </div>

            <div className="feature-item">
              <div className="feature-icon">
                <ShieldCheck size={20} />
              </div>

              <div>
                <h3>Secure Recovery</h3>
                <p>Protect your workspace access.</p>
              </div>
            </div>
          </div>

          <div className="left-footer">
            © 2026 EquipTrack. All rights reserved.
          </div>
        </div>

        <div className="login-right">
          <motion.div
            className="login-form-wrapper"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <div className="form-heading">
              <span className="form-label">NEW PASSWORD</span>

              <h2>Reset your password</h2>

              <p>
                Enter your new password below.
                Make sure it&apos;s secure and unique.
              </p>
            </div>

            <form
              className="login-form"
              onSubmit={handleSubmit}
            >
              <div className="form-group">
                <label htmlFor="new_password">
                  New password
                </label>

                <div className="input-wrapper">
                  <LockKeyhole size={19} />

                  <input
                    id="new_password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter new password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={8}
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="confirm_password">
                  Confirm new password
                </label>

                <div className="input-wrapper">
                  <LockKeyhole size={19} />

                  <input
                    id="confirm_password"
                    type={
                      showConfirmPassword ? "text" : "password"
                    }
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) =>
                      setConfirmPassword(e.target.value)
                    }
                    minLength={8}
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    aria-label="Toggle confirmation password visibility"
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="error-message">
                  {error}
                </p>
              )}

              {success && (
                <p role="status" className="success-message">
                  {success}
                </p>
              )}

              <button
                type="submit"
                className="login-button"
                disabled={loading}
              >
                {loading ? "Resetting..." : "Reset password"}
                {!loading && <ArrowRight size={19} />}
              </button>
            </form>

            <div className="signup-text">
              Remember your password?
              <Link href="/"> Sign in</Link>
            </div>

            <div className="security-note">
              <ShieldCheck size={17} />
              <span>Your password is securely protected</span>
            </div>
          </motion.div>
        </div>
      </motion.section>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="login-page flex min-h-screen items-center justify-center">
          <p>Loading password reset...</p>
        </main>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
