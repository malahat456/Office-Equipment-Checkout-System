
"use client";

import { useState } from "react";
import { requestPasswordReset } from "@/lib/api";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Mail,
  ArrowLeft,
  ArrowRight,
  Package,
  ShieldCheck,
  KeyRound,
} from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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
            <h1>Don&apos;t worry.<br />We&apos;ve got you.</h1>
            <p>
              Forgetting a password happens.
              We&apos;ll help you securely regain access
              to your equipment workspace.
            </p>
          </div>

          <div className="feature-list">
            <div className="feature-item">
              <div className="feature-icon">
                <KeyRound size={20} />
              </div>
              <div>
                <h3>Secure Password Recovery</h3>
                <p>Reset your password through email.</p>
              </div>
            </div>

            <div className="feature-item">
              <div className="feature-icon">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h3>Protected Access</h3>
                <p>Your account security matters.</p>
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
              <span className="form-label">PASSWORD RECOVERY</span>
              <h2>Forgot your password?</h2>
              <p>
                Enter your registered email address.
                We&apos;ll send you a link to reset your password.
              </p>
            </div>

            <form
              className="login-form"
              onSubmit={async (e) => {
                e.preventDefault();
                setLoading(true);
                setError("");
                setSuccess("");
                try {
                  const result = await requestPasswordReset(email);
                  setSuccess(result.message || "If your account exists, a reset link has been sent. Check the backend terminal for the local development link.");
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Unable to send reset link.");
                } finally {
                  setLoading(false);
                }
              }}
            >
              <div className="form-group">
                <label htmlFor="email">Email address</label>
                <div className="input-wrapper">
                  <Mail size={19} />
                  <input
                    id="email"
                    type="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
              {success && <p role="status" className="text-sm text-emerald-700">{success}</p>}
              <button type="submit" className="login-button" disabled={loading}>
                {loading ? "Sending..." : "Send reset link"}
                {!loading && <ArrowRight size={19} />}
              </button>
            </form>

            <div className="signup-text">
              Remember your password?
              <Link href="/"> Sign in</Link>
            </div>

            <Link href="/" className="forgot-link">
              <ArrowLeft
                size={15}
                style={{
                  display: "inline",
                  verticalAlign: "middle",
                  marginRight: "6px",
                }}
              />
              Back to login
            </Link>

            <div className="security-note">
              <ShieldCheck size={17} />
              <span>Secure password recovery</span>
            </div>
          </motion.div>
        </div>
      </motion.section>
    </main>
  );
}
