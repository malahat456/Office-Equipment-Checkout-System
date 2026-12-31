
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "motion/react";
import {
  User,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  Package,
  ShieldCheck,
  Laptop,
} from "lucide-react";

import { signupUser } from "@/lib/api";

export default function SignupPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await signupUser(fullName.trim(), email.trim(), password);
      router.push("/?message=signup-success");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create your account."
      );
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
            <span className="eyebrow">EQUIPMENT MANAGEMENT SYSTEM</span>
            <h1>Work smarter.<br />Stay organized.</h1>
            <p>
              Create your account and experience a smarter
              way to manage workplace equipment and requests.
            </p>
          </div>

          <div className="feature-list">
            <div className="feature-item">
              <div className="feature-icon">
                <Laptop size={20} />
              </div>
              <div>
                <h3>Easy Equipment Access</h3>
                <p>Find and request workplace assets.</p>
              </div>
            </div>

            <div className="feature-item">
              <div className="feature-icon">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h3>Secure Account</h3>
                <p>Your workspace stays protected.</p>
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
              <span className="form-label">JOIN EQUIPTRACK</span>
              <h2>Create your account</h2>
              <p>Enter your details to get started with your workspace.</p>
            </div>

            <form className="login-form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="full_name">Full name</label>
                <div className="input-wrapper">
                  <User size={19} />
                  <input
                    id="full_name"
                    type="text"
                    placeholder="Enter your full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    maxLength={100}
                    autoComplete="name"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="signup_email">Email address</label>
                <div className="input-wrapper">
                  <Mail size={19} />
                  <input
                    id="signup_email"
                    type="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="signup_password">Password</label>
                <div className="input-wrapper">
                  <LockKeyhole size={19} />
                  <input
                    id="signup_password"
                    type={showPassword ? "text" : "password"}
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={8}
                    autoComplete="new-password"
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

              {error && (
                <p role="alert" className="text-sm text-red-600">
                  {error}
                </p>
              )}

              <button type="submit" className="login-button" disabled={loading}>
                {loading ? "Creating account..." : "Create account"}
                {!loading && <ArrowRight size={19} />}
              </button>
            </form>

            <div className="signup-text">
              Already have an account?
              <Link href="/"> Sign in</Link>
            </div>

            <div className="security-note">
              <ShieldCheck size={17} />
              <span>Your information is securely protected</span>
            </div>
          </motion.div>
        </div>
      </motion.section>
    </main>
  );
}
