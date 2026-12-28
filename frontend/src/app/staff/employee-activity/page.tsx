
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";

import {
  ArrowLeft,
  Activity,
  Users,
  Package,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Search,
  CalendarDays,
  Laptop,
  AlertTriangle,
  History,
  ArrowUpRight,
} from "lucide-react";

import { getEquipment, Equipment } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface ActivityRequest {
  id: number;
  employee: number | { id: number; full_name?: string; email?: string };
  employee_name?: string;
  equipment:
    | number
    | { id: number; name?: string; asset_tag?: string };
  note: string;
  status: string;
  requested_at: string;
  approved_at: string | null;
  picked_up_at: string | null;
  due_at: string | null;
  returned_at: string | null;
  return_condition_note?: string;
  rejection_reason?: string;
  cancellation_reason?: string;
  processed_by: number | null;
}

type FilterStatus =
  | "all"
  | "pending"
  | "approved"
  | "checked_out"
  | "returned"
  | "rejected"
  | "cancelled";

const filters: { label: string; value: FilterStatus }[] = [
  { label: "All Activity", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Checked Out", value: "checked_out" },
  { label: "Returned", value: "returned" },
  { label: "Rejected", value: "rejected" },
  { label: "Cancelled", value: "cancelled" },
];

function getEmployeeId(employee: ActivityRequest["employee"]) {
  return typeof employee === "object" ? employee.id : employee;
}

function getEmployeeName(employee: ActivityRequest["employee"]) {
  if (typeof employee === "object") {
    return employee.full_name || employee.email || `Employee #${employee.id}`;
  }

  return `Employee #${employee}`;
}

function getEquipmentId(equipment: ActivityRequest["equipment"]) {
  return typeof equipment === "object" ? equipment.id : equipment;
}

function getEquipmentName(
  equipment: ActivityRequest["equipment"],
  equipmentList: Equipment[]
) {
  if (typeof equipment === "object") {
    return equipment.name || `Equipment #${equipment.id}`;
  }

  const item = equipmentList.find((e) => e.id === equipment);

  return item?.name || `Equipment #${equipment}`;
}

function getAssetTag(
  equipment: ActivityRequest["equipment"],
  equipmentList: Equipment[]
) {
  if (typeof equipment === "object") {
    return equipment.asset_tag || "Asset tag unavailable";
  }

  const item = equipmentList.find((e) => e.id === equipment);

  return item?.asset_tag || "Asset tag unavailable";
}

function formatDate(date: string | null | undefined) {
  if (!date) return "Not recorded";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not recorded";

  return parsed.toLocaleString("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function isOverdue(request: ActivityRequest) {
  return (
    request.status === "checked_out" &&
    !!request.due_at &&
    new Date(request.due_at).getTime() < Date.now()
  );
}

function getStatusStyle(status: string) {
  switch (status) {
    case "pending":
      return "bg-amber-50 text-amber-700 border-amber-200";

    case "approved":
      return "bg-blue-50 text-blue-700 border-blue-200";

    case "checked_out":
      return "bg-purple-50 text-purple-700 border-purple-200";

    case "returned":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";

    case "rejected":
      return "bg-red-50 text-red-700 border-red-200";

    case "cancelled":
      return "bg-slate-100 text-slate-600 border-slate-200";

    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
}

function getStatusLabel(status: string) {
  return status.replaceAll("_", " ");
}

export default function EmployeeActivityPage() {
  const [requests, setRequests] = useState<ActivityRequest[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterStatus>("all");

  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const loadActivity = useCallback(async (isRefresh = false) => {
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

      const [requestResponse, equipmentData] = await Promise.all([
        fetch(`${API_URL}/loans/all-requests/`, {
          method: "GET",
          cache: "no-store",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Token ${token}`,
          },
        }),
        getEquipment(),
      ]);

      const requestData = await requestResponse.json();

      if (!requestResponse.ok) {
        throw new Error(
          requestData.error ||
            requestData.message ||
            requestData.detail ||
            "Unable to load employee activity."
        );
      }

      if (!Array.isArray(requestData)) {
        throw new Error("Unexpected response received from the server.");
      }

      setRequests(requestData);
      setEquipment(equipmentData);
      setLastUpdated(new Date());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading activity."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadActivity();
  }, [loadActivity]);

  const overdueCount = useMemo(
    () => requests.filter(isOverdue).length,
    [requests]
  );

  const activeLoans = useMemo(
    () =>
      requests.filter(
        (request) =>
          request.status === "approved" ||
          request.status === "checked_out"
      ).length,
    [requests]
  );

  const returnedCount = useMemo(
    () => requests.filter((request) => request.status === "returned").length,
    [requests]
  );

  const pendingCount = useMemo(
    () => requests.filter((request) => request.status === "pending").length,
    [requests]
  );

  const filteredRequests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return [...requests]
      .filter((request) => {
        const matchesFilter =
          activeFilter === "all" || request.status === activeFilter;

        const employeeName = request.employee_name || getEmployeeName(request.employee);
        const employeeId = String(getEmployeeId(request.employee));

        const equipmentName = getEquipmentName(
          request.equipment,
          equipment
        );

        const assetTag = getAssetTag(request.equipment, equipment);

        const matchesSearch =
          !query ||
          employeeName.toLowerCase().includes(query) ||
          employeeId.includes(query) ||
          equipmentName.toLowerCase().includes(query) ||
          assetTag.toLowerCase().includes(query) ||
          String(request.id).includes(query);

        return matchesFilter && matchesSearch;
      })
      .sort(
        (a, b) =>
          new Date(b.requested_at).getTime() -
          new Date(a.requested_at).getTime()
      );
  }, [requests, equipment, searchQuery, activeFilter]);

  const stats = [
    {
      title: "Total Requests",
      value: requests.length,
      description: "All employee requests",
      icon: Activity,
      iconStyle: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Active Loans",
      value: activeLoans,
      description: "Approved or checked out",
      icon: Package,
      iconStyle: "bg-blue-50 text-blue-600",
    },
    {
      title: "Returned",
      value: returnedCount,
      description: "Successfully completed",
      icon: CheckCircle2,
      iconStyle: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Overdue",
      value: overdueCount,
      description: "Past their due date",
      icon: AlertTriangle,
      iconStyle: "bg-red-50 text-red-600",
    },
  ];

  function getTimeline(request: ActivityRequest) {
    const events = [
      {
        label: "Request submitted",
        date: request.requested_at,
        color: "bg-indigo-500",
      },
      {
        label: "Request approved",
        date: request.approved_at,
        color: "bg-blue-500",
      },
      {
        label: "Equipment picked up",
        date: request.picked_up_at,
        color: "bg-purple-500",
      },
      {
        label: "Equipment returned",
        date: request.returned_at,
        color: "bg-emerald-500",
      },
    ];

    return events.filter((event) => event.date);
  }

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

        {/* Page Header */}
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
              Employee Activity
            </h1>

            <p className="mt-2 text-slate-500">
              Monitor employee equipment requests, checkouts and returns.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadActivity(true)}
            disabled={refreshing || loading}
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
              onClick={() => setError("")}
              className="font-semibold hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Statistics */}
        <div className="mb-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat, index) => {
            const Icon = stat.icon;

            return (
              <motion.div
                key={stat.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.08 }}
                whileHover={{ y: -4 }}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className={`rounded-xl p-3 ${stat.iconStyle}`}>
                    <Icon size={23} />
                  </div>

                  <ArrowUpRight size={18} className="text-slate-300" />
                </div>

                <p className="mt-5 text-sm font-medium text-slate-500">
                  {stat.title}
                </p>

                <h2 className="mt-1 text-3xl font-bold text-slate-900">
                  {loading ? "—" : stat.value}
                </h2>

                <p className="mt-2 text-xs text-slate-400">
                  {stat.description}
                </p>
              </motion.div>
            );
          })}
        </div>

        {/* Activity Overview */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Activity Overview
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Current request activity across employees.
              </p>
            </div>

            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
              <Users size={22} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Pending Requests</p>
              <p className="mt-2 text-2xl font-bold text-amber-600">
                {loading ? "—" : pendingCount}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Active Loans</p>
              <p className="mt-2 text-2xl font-bold text-blue-600">
                {loading ? "—" : activeLoans}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Overdue Loans</p>
              <p className="mt-2 text-2xl font-bold text-red-600">
                {loading ? "—" : overdueCount}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Activity List */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

          <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Employee Activity Log
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                View and monitor all employee equipment transactions.
              </p>
            </div>

            <span className="w-fit rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-600">
              {filteredRequests.length} Records
            </span>
          </div>

          {/* Search */}
          <div className="relative mb-5">
            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search employee name, equipment, asset tag or request ID..."
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-12 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          {/* Filters */}
          <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
            {filters.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => setActiveFilter(filter.value)}
                className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold capitalize transition ${
                  activeFilter === filter.value
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {/* Last Updated */}
          <div className="mb-5 flex items-center gap-2 text-xs text-slate-400">
            <Clock size={14} />
            {lastUpdated
              ? `Last updated: ${lastUpdated.toLocaleTimeString()}`
              : "Waiting for activity data..."}
          </div>

          {/* Loading */}
          {loading ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-12 text-center">
              <RefreshCw
                size={30}
                className="mx-auto mb-3 animate-spin text-indigo-500"
              />
              <p className="text-sm font-medium text-slate-500">
                Loading employee activity...
              </p>
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
              <History
                size={38}
                className="mx-auto mb-3 text-slate-400"
              />

              <h3 className="font-semibold text-slate-800">
                No Activity Found
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                {searchQuery || activeFilter !== "all"
                  ? "Try changing your search or filter."
                  : "Employee activity will appear here when requests are submitted."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRequests.map((request, index) => {
                const employeeName = request.employee_name || getEmployeeName(request.employee);

                const employeeId = getEmployeeId(request.employee);

                const equipmentName = getEquipmentName(
                  request.equipment,
                  equipment
                );

                const assetTag = getAssetTag(
                  request.equipment,
                  equipment
                );

                const overdue = isOverdue(request);

                const timeline = getTimeline(request);

                return (
                  <motion.div
                    key={request.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(index * 0.04, 0.3) }}
                    className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-200 hover:shadow-md md:p-6"
                  >
                    {/* Record Header */}
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="flex items-start gap-3">
                        <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                          <Laptop size={23} />
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                            Request #{request.id}
                          </p>

                          <h3 className="mt-1 text-lg font-bold text-slate-900">
                            {equipmentName}
                          </h3>

                          <p className="mt-1 text-sm text-slate-500">
                            {assetTag}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {overdue && (
                          <span className="rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700">
                            Overdue
                          </span>
                        )}

                        <span
                          className={`rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${getStatusStyle(request.status)}`}
                        >
                          {getStatusLabel(request.status)}
                        </span>
                      </div>
                    </div>

                    {/* Employee Details */}
                    <div className="mt-5 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-3">
                      <div>
                        <p className="text-xs font-medium text-slate-400">
                          Employee
                        </p>

                        <p className="mt-1 font-semibold text-slate-800">
                          {employeeName}
                        </p>

                        <p className="text-xs text-slate-500">
                          Employee ID: {employeeId}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-slate-400">
                          Request Date
                        </p>

                        <p className="mt-1 text-sm font-semibold text-slate-800">
                          {formatDate(request.requested_at)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-slate-400">
                          Due Date
                        </p>

                        <p
                          className={`mt-1 text-sm font-semibold ${
                            overdue ? "text-red-600" : "text-slate-800"
                          }`}
                        >
                          {formatDate(request.due_at)}
                        </p>
                      </div>
                    </div>

                    {/* Request Note */}
                    {request.note && (
                      <div className="mt-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Employee Note
                        </p>

                        <p className="mt-1 text-sm leading-6 text-slate-600">
                          {request.note}
                        </p>
                      </div>
                    )}

                    {/* Activity Timeline */}
                    <div className="mt-5 border-t border-slate-100 pt-5">
                      <div className="mb-4 flex items-center gap-2">
                        <CalendarDays
                          size={17}
                          className="text-indigo-600"
                        />

                        <h4 className="text-sm font-bold text-slate-800">
                          Activity Timeline
                        </h4>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {timeline.map((event) => (
                          <div
                            key={event.label}
                            className="flex items-start gap-3"
                          >
                            <span
                              className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${event.color}`}
                            />

                            <div>
                              <p className="text-xs font-semibold text-slate-700">
                                {event.label}
                              </p>

                              <p className="mt-1 text-xs text-slate-400">
                                {formatDate(event.date)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Additional Status Information */}
                    {(request.rejection_reason ||
                      request.cancellation_reason ||
                      request.return_condition_note) && (
                      <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
                        {request.rejection_reason && (
                          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                            <strong>Rejection Reason:</strong>{" "}
                            {request.rejection_reason}
                          </div>
                        )}

                        {request.cancellation_reason && (
                          <div className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700">
                            <strong>Cancellation Reason:</strong>{" "}
                            {request.cancellation_reason}
                          </div>
                        )}

                        {request.return_condition_note && (
                          <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                            <strong>Return Condition:</strong>{" "}
                            {request.return_condition_note}
                          </div>
                        )}
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-400">
          <Activity size={14} />
          Employee Activity Monitoring
        </div>
      </div>
    </main>
  );
}
