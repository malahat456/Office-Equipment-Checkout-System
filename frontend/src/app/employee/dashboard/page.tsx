
"use client";

import { motion } from "motion/react";
import Link from "next/link";
import {
  Package,
  Laptop,
  ClipboardList,
  UserRound,
  Loader2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface User {
  id?: number;
  full_name?: string;
  email?: string;
  role?: string;
}

export default function EmployeeDashboard() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    if (!token || !savedUser) {
      router.replace("/?message=not-logged-in");
      return;
    }

    try {
      const parsedUser: User = JSON.parse(savedUser);

      if (parsedUser.role !== "employee") {
        router.replace("/");
        return;
      }

      setUser(parsedUser);
      setCheckingAuth(false);
    } catch {
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      router.replace("/?message=not-logged-in");
    }
  }, [router]);

  // Authentication Loading Screen
  if (checkingAuth) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 text-slate-500">
          <Loader2 size={22} className="animate-spin" />
          Checking authentication...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-6xl"
      >
        {/* Header */}
        <div className="mb-10 flex items-center gap-3">
          <div className="rounded-xl bg-blue-600 p-3 text-white">
            <Package size={25} />
          </div>

          <h1 className="text-2xl font-bold text-slate-900">
            EquipTrack
          </h1>
        </div>

        {/* Welcome Section */}
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
            Employee Workspace
          </p>

          <h2 className="mt-2 text-3xl font-bold text-slate-900">
            Welcome back, {user?.full_name || "Employee"}!
          </h2>

          <p className="mt-2 text-slate-500">
            Manage your equipment and track your loan requests.
          </p>
        </div>

        {/* Dashboard Cards */}
        <div className="grid gap-5 md:grid-cols-3">

          {/* Browse Equipment */}
          <Link
            href="/employee/equipment"
            className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
          >
            <DashboardCard
              icon={<Laptop size={25} />}
              title="Browse Equipment"
              description="Explore available workplace equipment."
            />
          </Link>

          {/* My Requests */}
          <Link
            href="/employee/requests"
            className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
          >
            <DashboardCard
              icon={<ClipboardList size={25} />}
              title="My Requests"
              description="View and track your equipment requests."
            />
          </Link>

          {/* My Profile */}
          <Link
            href="/employee/profile"
            className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
          >
            <DashboardCard
              icon={<UserRound size={25} />}
              title="My Profile"
              description="View your account information."
            />
          </Link>

        </div>
      </motion.div>
    </main>
  );
}

// Reusable Dashboard Card
function DashboardCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <motion.div
      whileHover={{ y: -5 }}
      className="h-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-lg"
    >
      <div className="mb-5 inline-flex rounded-xl bg-blue-50 p-3 text-blue-600">
        {icon}
      </div>

      <h3 className="text-lg font-semibold text-slate-900">
        {title}
      </h3>

      <p className="mt-2 text-sm leading-6 text-slate-500">
        {description}
      </p>
    </motion.div>
  );
}
