
"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  Laptop,
  ShieldCheck,
  Package,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { loginUser } from "@/lib/api";

function LoginContent() {
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  // Messages sent by the page that redirected here
  const message = searchParams.get("message");
  const [error, setError] = useState(
    message === "not-logged-in"
      ? "You are not logged in. Please login first."
      : ""
  );
  const [success, setSuccess] = useState(
    message === "signup-success"
      ? "Account created successfully. Please sign in."
      : message === "logout-success"
        ? "Logout successful! You have been logged out."
        : ""
  );

  // Remove the message from the address once it is shown
  useEffect(() => {
    if (message) {
      router.replace("/");
    }
  }, [message, router]);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const data = await loginUser(email, password);

      // Save authentication details
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      setSuccess(`Welcome back, ${data.user.full_name}!`);

      setTimeout(() => {
        if (data.user.role === "staff") {
          router.push("/staff/dashboard");
        } else {
          router.push("/employee/dashboard");
        }
      }, 1000);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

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
            <span className="eyebrow">
              EQUIPMENT MANAGEMENT SYSTEM
            </span>

            <h1>
              Welcome
              <br />
              back.
            </h1>

            <p>
              Manage your workplace equipment, track requests and stay
              organized with everything in one place.
            </p>
          </div>

          <div className="feature-list">
            <div className="feature-item">
              <div className="feature-icon">
                <Laptop size={20} />
              </div>

              <div>
                <h3>Smart Equipment Tracking</h3>
                <p>Keep your assets organized.</p>
              </div>
            </div>

            <div className="feature-item">
              <div className="feature-icon">
                <ShieldCheck size={20} />
              </div>

              <div>
                <h3>Secure Access</h3>
                <p>Your workplace, protected.</p>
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
              <span className="form-label">GET STARTED</span>

              <h2>Sign in to your account</h2>

              <p>
                Enter your details to access your workspace.
              </p>
            </div>

            <form className="login-form" onSubmit={handleLogin}>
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

              <div className="form-group">
                <div className="password-label">
                  <label htmlFor="password">Password</label>

                  <a href="/forgot-password">
                    Forgot password?
                  </a>
                </div>

                <div className="input-wrapper">
                  <LockKeyhole size={19} />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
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

              {/* Error Message */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  role="alert"
                  className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
                >
                  <AlertCircle size={18} className="shrink-0" />
                  {error}
                </motion.div>
              )}

              {/* Success Message */}
              {success && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  role="status"
                  className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
                >
                  <CheckCircle2 size={18} className="shrink-0" />
                  {success}
                </motion.div>
              )}

              <button
                type="submit"
                className="login-button"
                disabled={loading}
              >
                {loading ? "Signing in..." : "Sign in"}

                {!loading && <ArrowRight size={19} />}
              </button>
            </form>

            <div className="signup-text">
              Don&apos;t have an account?
              <a href="/signup"> Create account</a>
            </div>

            <div className="security-note">
              <ShieldCheck size={17} />
              <span>
                Secure access to your equipment workspace
              </span>
            </div>
          </motion.div>
        </div>
      </motion.section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="login-page flex min-h-screen items-center justify-center">
          <p className="text-sm text-slate-500">Loading sign in...</p>
        </main>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
