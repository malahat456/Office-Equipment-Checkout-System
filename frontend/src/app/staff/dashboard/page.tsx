"use client";

import { useEffect, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { Package, Laptop, ClipboardCheck, Users, Settings, PackageCheck, AlertTriangle } from "lucide-react";
import Link from "next/link";

export default function StaffDashboard() {
  const [user, setUser] = useState<{ full_name?: string }>({});

  useEffect(() => {
    const savedUser = localStorage.getItem("user");

    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        setUser({});
      }
    }
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-6xl"
      >
        {/* Header */}
        <div className="mb-10 flex items-center gap-3">
          <div className="rounded-xl bg-indigo-600 p-3 text-white">
            <Package size={25} />
          </div>

          <h1 className="text-2xl font-bold text-slate-900">EquipTrack</h1>
        </div>

        {/* Welcome Section */}
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
            Staff Workspace
          </p>

          <h2 className="mt-2 text-3xl font-bold text-slate-900">
            Welcome back, {user.full_name || "Staff"}!
          </h2>

          <p className="mt-2 text-slate-500">
            Manage workplace equipment, employees and loan requests.
          </p>
        </div>

        {/* Dashboard Cards */}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/staff/equipment"
            className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600"
          >
            <DashboardCard
              icon={<Laptop size={25} />}
              title="Equipment Management"
              description="Create, update and manage workplace equipment."
            />
          </Link>

          <Link
            href="/staff/requests"
            className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600"
          >
            <DashboardCard
              icon={<ClipboardCheck size={25} />}
              title="Loan Requests"
              description="Review, approve and reject employee requests."
            />
          </Link>

          <Link
            href="/staff/requests?status=checked_out"
            className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600"
          >
            <DashboardCard
              icon={<PackageCheck size={25} />}
              title="Active Loans"
              description="See who has each item and when it is due back."
            />
          </Link>

          <Link
            href="/staff/requests?status=overdue"
            className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600"
          >
            <DashboardCard
              icon={<AlertTriangle size={25} />}
              title="Overdue Loans"
              description="Find items that are past their due date."
            />
          </Link>

          {/* Employee Activity */}
          <Link
            href="/staff/employee-activity"
            className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600"
          >
            <DashboardCard
              icon={<Users size={25} />}
              title="Employee Activity"
              description="Monitor equipment checkout activity."
            />
          </Link>

          <Link
            href="/staff/inventory"
            className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600"
          >
            <DashboardCard
              icon={<Package size={25} />}
              title="Inventory"
              description="Monitor equipment availability and status."
            />
          </Link>

          <Link
            href="/staff/management"
            className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600"
          >
            <DashboardCard
              icon={<Settings size={25} />}
              title="Management"
              description="Manage equipment operations and records."
            />
          </Link>
        </div>
      </motion.div>
    </main>
  );
}

function DashboardCard({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <motion.div
      whileHover={{ y: -5 }}
      className="h-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-lg"
    >
      <div className="mb-5 inline-flex rounded-xl bg-indigo-50 p-3 text-indigo-600">
        {icon}
      </div>

      <h3 className="text-lg font-semibold text-slate-900">{title}</h3>

      <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
    </motion.div>
  );
}
