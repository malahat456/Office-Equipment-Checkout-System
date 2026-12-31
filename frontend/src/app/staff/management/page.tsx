
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";

import {
  ArrowLeft,
  ArrowRight,
  Settings,
  Package,
  Laptop,
  ClipboardCheck,
  Users,
  Boxes,
  CheckCircle2,
  Clock,
  Wrench,
  Archive,
  RefreshCw,
  Activity,
  AlertTriangle,
  History,
} from "lucide-react";

import { getEquipment, Equipment } from "@/lib/api";
import { isOverdue } from "@/lib/format";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface LoanRequest {
  id: number;
  employee: number;
  equipment: number;
  note: string;
  status: string;
  requested_at: string;
  approved_at: string | null;
  picked_up_at: string | null;
  due_at: string | null;
  returned_at: string | null;
}

function formatDate(date: string | null) {
  if (!date) return "Not recorded";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not recorded";

  return parsed.toLocaleString("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function statusStyle(status: string) {
  switch (status) {
    case "available":
    case "returned":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";

    case "reserved":
    case "approved":
      return "bg-blue-50 text-blue-700 border-blue-200";

    case "checked_out":
      return "bg-purple-50 text-purple-700 border-purple-200";

    case "pending":
      return "bg-amber-50 text-amber-700 border-amber-200";

    case "maintenance":
      return "bg-orange-50 text-orange-700 border-orange-200";

    case "retired":
    case "cancelled":
      return "bg-slate-100 text-slate-600 border-slate-200";

    case "rejected":
      return "bg-red-50 text-red-700 border-red-200";

    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

export default function StaffManagementPage() {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [requests, setRequests] = useState<LoanRequest[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const loadManagementData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Authentication token not found. Please login again.");
      }

      const [equipmentData, requestResponse] = await Promise.all([
        getEquipment(),
        fetch(`${API_URL}/loans/all-requests/`, {
          method: "GET",
          cache: "no-store",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Token ${token}`,
          },
        }),
      ]);

      const requestData = await requestResponse.json();

      if (!requestResponse.ok) {
        throw new Error(
          requestData.error ||
            requestData.message ||
            requestData.detail ||
            "Failed to load management records."
        );
      }

      if (!Array.isArray(requestData)) {
        throw new Error("Unexpected loan records response.");
      }

      setEquipment(equipmentData);
      setRequests(requestData);
      setLastUpdated(new Date());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load management data."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Runs just after the effect, so the effect itself does not set state.
  useEffect(() => {
    void Promise.resolve().then(() => loadManagementData());
  }, [loadManagementData]);

  const equipmentStats = useMemo(() => ({
    total: equipment.length,
    available: equipment.filter((item) => item.status === "available").length,
    reserved: equipment.filter((item) => item.status === "reserved").length,
    checkedOut: equipment.filter((item) => item.status === "checked_out").length,
    maintenance: equipment.filter((item) => item.status === "maintenance").length,
    retired: equipment.filter((item) => item.status === "retired").length,
  }), [equipment]);

  const requestStats = useMemo(() => ({
    total: requests.length,
    pending: requests.filter((item) => item.status === "pending").length,
    active: requests.filter(
      (item) =>
        item.status === "approved" || item.status === "checked_out"
    ).length,
    returned: requests.filter((item) => item.status === "returned").length,
    rejected: requests.filter((item) => item.status === "rejected").length,
    cancelled: requests.filter((item) => item.status === "cancelled").length,
    overdue: requests.filter(isOverdue).length,
  }), [requests]);

  const recentEquipment = useMemo(
    () =>
      [...equipment]
        .sort((a, b) => b.id - a.id)
        .slice(0, 5),
    [equipment]
  );

  const recentRequests = useMemo(
    () =>
      [...requests]
        .sort(
          (a, b) =>
            new Date(b.requested_at).getTime() -
            new Date(a.requested_at).getTime()
        )
        .slice(0, 5),
    [requests]
  );

  const managementLinks = [
    {
      title: "Equipment Management",
      description: "Create, edit, maintain and retire equipment.",
      href: "/staff/equipment",
      icon: Laptop,
      color: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Inventory",
      description: "Monitor equipment availability and status.",
      href: "/staff/inventory",
      icon: Boxes,
      color: "bg-blue-50 text-blue-600",
    },
    {
      title: "Loan Requests",
      description: "Review and process employee requests.",
      href: "/staff/requests",
      icon: ClipboardCheck,
      color: "bg-amber-50 text-amber-600",
    },
    {
      title: "Employee Activity",
      description: "Monitor employee equipment activity.",
      href: "/staff/employee-activity",
      icon: Users,
      color: "bg-purple-50 text-purple-600",
    },
  ];

  const summaryCards = [
    {
      title: "Total Equipment",
      value: equipmentStats.total,
      description: "Registered equipment items",
      icon: Package,
      color: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Available Items",
      value: equipmentStats.available,
      description: "Ready for employee requests",
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Active Loans",
      value: requestStats.active,
      description: "Approved or checked out",
      icon: Activity,
      color: "bg-purple-50 text-purple-600",
    },
    {
      title: "Pending Requests",
      value: requestStats.pending,
      description: "Waiting for staff review",
      icon: Clock,
      color: "bg-amber-50 text-amber-600",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-7xl">

        {/* Back Navigation */}
        <Link
          href="/staff/dashboard"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-indigo-600"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center"
        >
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
              Staff Workspace
            </p>

            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              Management
            </h1>

            <p className="mt-2 text-slate-500">
              Manage equipment operations and monitor system records.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadManagementData(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-indigo-50 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </motion.div>

        {/* Error */}
        {error && (
          <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <span>{error}</span>

            <button
              type="button"
              onClick={() => setError("")}
              className="font-semibold hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Summary Cards */}
        <div className="mb-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((card, index) => {
            const Icon = card.icon;

            return (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.08 }}
                whileHover={{ y: -4 }}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
              >
                <div className={`inline-flex rounded-xl p-3 ${card.color}`}>
                  <Icon size={23} />
                </div>

                <p className="mt-5 text-sm font-medium text-slate-500">
                  {card.title}
                </p>

                <h2 className="mt-1 text-3xl font-bold text-slate-900">
                  {loading ? "—" : card.value}
                </h2>

                <p className="mt-2 text-xs text-slate-400">
                  {card.description}
                </p>
              </motion.div>
            );
          })}
        </div>

        {/* Operations Shortcuts */}
        <section className="mb-8">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-slate-900">
              Operations Center
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Open a management area to perform operational tasks.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {managementLinks.map((link, index) => {
              const Icon = link.icon;

              return (
                <motion.div
                  key={link.title}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.07 }}
                  whileHover={{ y: -4 }}
                >
                  <Link
                    href={link.href}
                    className="group block h-full rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-200 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600"
                  >
                    <div className="mb-5 flex items-center justify-between">
                      <div className={`rounded-xl p-3 ${link.color}`}>
                        <Icon size={23} />
                      </div>

                      <ArrowRight
                        size={19}
                        className="text-slate-300 transition group-hover:translate-x-1 group-hover:text-indigo-600"
                      />
                    </div>

                    <h3 className="font-bold text-slate-900">
                      {link.title}
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      {link.description}
                    </p>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Equipment Operations */}
        <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
              <Settings size={22} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Equipment Operations
              </h2>
              <p className="text-sm text-slate-500">
                Current equipment status across the inventory.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-emerald-600">
                <CheckCircle2 size={18} />
                <span className="text-sm font-semibold">Available</span>
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {loading ? "—" : equipmentStats.available}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-blue-600">
                <Package size={18} />
                <span className="text-sm font-semibold">Reserved</span>
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {loading ? "—" : equipmentStats.reserved}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-purple-600">
                <Laptop size={18} />
                <span className="text-sm font-semibold">Checked Out</span>
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {loading ? "—" : equipmentStats.checkedOut}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-amber-600">
                <Wrench size={18} />
                <span className="text-sm font-semibold">Maintenance</span>
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {loading ? "—" : equipmentStats.maintenance}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-slate-600">
                <Archive size={18} />
                <span className="text-sm font-semibold">Retired</span>
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {loading ? "—" : equipmentStats.retired}
              </p>
            </div>
          </div>
        </section>

        {/* Loan Operations */}
        <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <ClipboardCheck size={22} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Loan Operations
              </h2>
              <p className="text-sm text-slate-500">
                Overview of employee equipment requests.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-500">
                Total Requests
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {loading ? "—" : requestStats.total}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-500">
                Returned
              </p>
              <p className="mt-2 text-2xl font-bold text-emerald-600">
                {loading ? "—" : requestStats.returned}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-500">
                Rejected
              </p>
              <p className="mt-2 text-2xl font-bold text-red-600">
                {loading ? "—" : requestStats.rejected}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-500">
                Cancelled
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-700">
                {loading ? "—" : requestStats.cancelled}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-red-600">
                <AlertTriangle size={16} />
                <p className="text-sm font-medium">Overdue Loans</p>
              </div>
              <p className="mt-2 text-2xl font-bold text-red-600">
                {loading ? "—" : requestStats.overdue}
              </p>
            </div>
          </div>
        </section>

        {/* Recent Equipment Records */}
        <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Recent Equipment Records
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Latest registered equipment items.
              </p>
            </div>

            <Link
              href="/staff/inventory"
              className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View Inventory
            </Link>
          </div>

          {loading ? (
            <p className="py-8 text-center text-sm text-slate-400">
              Loading equipment records...
            </p>
          ) : recentEquipment.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">
              No equipment records available.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-600px text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase tracking-wider text-slate-400">
                    <th className="pb-3 pr-4">Equipment</th>
                    <th className="pb-3 pr-4">Asset Tag</th>
                    <th className="pb-3 pr-4">Category</th>
                    <th className="pb-3">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {recentEquipment.map((item) => (
                    <tr
                      key={item.id}
                      className="border-b border-slate-50 last:border-0"
                    >
                      <td className="py-4 pr-4">
                        <p className="font-semibold text-slate-800">
                          {item.name}
                        </p>
                        <p className="text-xs text-slate-400">
                          Equipment #{item.id}
                        </p>
                      </td>

                      <td className="py-4 pr-4 text-sm text-slate-600">
                        {item.asset_tag}
                      </td>

                      <td className="py-4 pr-4 text-sm capitalize text-slate-600">
                        {item.category}
                      </td>

                      <td className="py-4">
                        <span
                          className={`rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${statusStyle(item.status)}`}
                        >
                          {formatStatus(item.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recent Loan Records */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Recent Loan Records
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Latest employee equipment requests.
              </p>
            </div>

            <Link
              href="/staff/requests"
              className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View Requests
            </Link>
          </div>

          {loading ? (
            <p className="py-8 text-center text-sm text-slate-400">
              Loading loan records...
            </p>
          ) : recentRequests.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">
              No loan records available.
            </p>
          ) : (
            <div className="space-y-3">
              {recentRequests.map((request) => (
                <div
                  key={request.id}
                  className="flex flex-col justify-between gap-3 rounded-xl bg-slate-50 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-semibold text-slate-800">
                      Request #{request.id}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Employee #{request.employee} · Equipment #{request.equipment}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      {formatDate(request.requested_at)}
                    </p>
                  </div>

                  <span
                    className={`w-fit rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${statusStyle(request.status)}`}
                  >
                    {formatStatus(request.status)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Footer */}
        <div className="mt-6 flex flex-col items-center justify-center gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <History size={14} />
            EquipTrack Management Center
          </div>

          {lastUpdated && (
            <p>Last updated: {lastUpdated.toLocaleTimeString()}</p>
          )}
        </div>
      </div>
    </main>
  );
}
