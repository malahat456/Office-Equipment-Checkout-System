
"use client";

import { useState } from "react";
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

export default function ResetPasswordPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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
            <h1>Secure your<br />account.</h1>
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
                <p>Choose a password that's hard to guess.</p>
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
                Make sure it's secure and unique.
              </p>
            </div>

            <form
              className="login-form"
              onSubmit={(e) => e.preventDefault()}
            >
              <div className="form-group">
                <label htmlFor="new_password">New password</label>
                <div className="input-wrapper">
                  <LockKeyhole size={19} />
                  <input
                    id="new_password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter new password"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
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
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm new password"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              <button type="submit" className="login-button">
                Reset password
                <ArrowRight size={19} />
              </button>
            </form>

            <div className="signup-text">
              Remember your password?
              <a href="/"> Sign in</a>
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
