
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";

import {
  ArrowLeft,
  UserRound,
  Mail,
  ShieldCheck,
  Package,
  Loader2,
  CheckCircle2,
} from "lucide-react";

interface User {
  id?: number;
  full_name?: string;
  email?: string;
  role?: string;
}

export default function EmployeeProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const savedUser = localStorage.getItem("user");

    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        setError("Unable to load profile information.");
      }
    } else {
      setError("User information not found. Please login again.");
    }

    setLoading(false);
  }, []);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 text-slate-500">
          <Loader2 size={22} className="animate-spin" />
          Loading profile...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-4xl">

        <Link
          href="/employee/dashboard"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-blue-600"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="mb-8">
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
              Employee Workspace
            </p>

            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              My Profile
            </h1>

            <p className="mt-2 text-slate-500">
              Manage and view your account information.
            </p>
          </div>

          {error && (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
              {error}
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            {/* Profile Header */}
            <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 to-indigo-600 p-8 text-white">
              <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/10" />

              <div className="relative flex flex-col items-center gap-5 sm:flex-row">
                <div className="flex h-24 w-24 items-center justify-center rounded-2xl border border-white/20 bg-white/20 shadow-lg">
                  <UserRound size={46} />
                </div>

                <div className="text-center sm:text-left">
                  <h2 className="text-2xl font-bold">
                    {user?.full_name || "Employee"}
                  </h2>

                  <p className="mt-2 text-sm text-blue-100">
                    EquipTrack Employee Account
                  </p>

                  <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                    <CheckCircle2 size={14} />
                    Active Account
                  </div>
                </div>
              </div>
            </div>

            {/* Account Information */}
            <div className="p-6 md:p-8">
              <h3 className="mb-6 text-lg font-bold text-slate-900">
                Account Information
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">

                <ProfileInfo
                  icon={<UserRound size={22} />}
                  title="Full Name"
                  value={user?.full_name || "Not available"}
                  color="blue"
                />

                <ProfileInfo
                  icon={<Mail size={22} />}
                  title="Email Address"
                  value={user?.email || "Not available"}
                  color="purple"
                />

                <ProfileInfo
                  icon={<ShieldCheck size={22} />}
                  title="Account Role"
                  value={user?.role || "Employee"}
                  color="green"
                  capitalize
                />

                <ProfileInfo
                  icon={<Package size={22} />}
                  title="User ID"
                  value={
                    user?.id !== undefined
                      ? String(user.id)
                      : "Not available"
                  }
                  color="orange"
                />

              </div>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            EquipTrack © 2026. All rights reserved.
          </p>
        </motion.div>
      </div>
    </main>
  );
}

function ProfileInfo({
  icon,
  title,
  value,
  color,
  capitalize = false,
}: {
  icon: React.ReactNode;
  title: string;
  value: string;
  color: "blue" | "purple" | "green" | "orange";
  capitalize?: boolean;
}) {
  const colorStyles = {
    blue: "bg-blue-100 text-blue-600",
    purple: "bg-purple-100 text-purple-600",
    green: "bg-emerald-100 text-emerald-600",
    orange: "bg-orange-100 text-orange-600",
  };

  return (
    <motion.div
      whileHover={{ y: -3 }}
      className="flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50 p-5 transition-shadow hover:shadow-md"
    >
      <div className={`rounded-xl p-3 ${colorStyles[color]}`}>
        {icon}
      </div>

      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {title}
        </p>

        <p
          className={`mt-1 break-words font-semibold text-slate-800 ${
            capitalize ? "capitalize" : ""
          }`}
        >
          {value}
        </p>
      </div>
    </motion.div>
  );
}
