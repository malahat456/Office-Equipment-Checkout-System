
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  ClipboardList,
  RefreshCw,
  CalendarDays,
  Package,
  Clock,
  CheckCircle2,
  XCircle,
  Laptop,
  Ban,
  CalendarCheck,
  AlertTriangle,
  PackageCheck,
  Timer,
} from "lucide-react";

import HistoryList from "@/components/HistoryList";
import {
  cancelLoanRequest,
  getMyRequests,
  getRequestHistory,
  LoanRequest,
  RequestHistoryEntry,
} from "@/lib/api";

export default function MyRequestsPage() {
  const [requests, setRequests] = useState<LoanRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [cancelError, setCancelError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [updates, setUpdates] = useState<{
    id: number;
    entries: RequestHistoryEntry[];
  } | null>(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getMyRequests();
      setRequests(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your requests."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  async function handleRefresh() {
    await loadRequests();
  }

  async function handleCancelRequest(requestId: number) {
    const reason = window.prompt(
      `Cancel Request #${requestId}? You can add a reason (optional):`
    );

    if (reason === null) return;

    setCancellingId(requestId);
    setCancelError("");
    setSuccessMessage("");
    setUpdates(null);

    try {
      await cancelLoanRequest(requestId, reason.trim());
      setSuccessMessage(`Request #${requestId} was cancelled.`);
    } catch (err) {
      setCancelError(
        err instanceof Error
          ? err.message
          : "Unable to cancel this request."
      );
    } finally {
      // Refresh either way: a failure usually means the status has changed.
      await loadRequests();
      setCancellingId(null);
    }
  }

  async function toggleUpdates(requestId: number) {
    if (updates?.id === requestId) {
      setUpdates(null);
      return;
    }

    try {
      setUpdates({ id: requestId, entries: await getRequestHistory(requestId) });
    } catch (err) {
      setCancelError(
        err instanceof Error ? err.message : "Unable to load updates."
      );
    }
  }

  // Status badge styling
  function getStatusStyle(status: string) {
    switch (status) {
      case "pending":
        return "bg-amber-50 text-amber-700 border-amber-200";

      case "approved":
        return "bg-blue-50 text-blue-700 border-blue-200";

      case "rejected":
        return "bg-red-50 text-red-700 border-red-200";

      case "cancelled":
        return "bg-slate-100 text-slate-600 border-slate-200";

      case "checked_out":
        return "bg-indigo-50 text-indigo-700 border-indigo-200";

      case "returned":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";

      default:
        return "bg-slate-100 text-slate-600 border-slate-200";
    }
  }

  function getStatusIcon(status: string) {
    switch (status) {
      case "pending":
        return <Clock size={15} />;

      case "approved":
        return <CheckCircle2 size={15} />;

      case "checked_out":
        return <PackageCheck size={15} />;

      case "returned":
        return <CheckCircle2 size={15} />;

      case "rejected":
        return <XCircle size={15} />;

      case "cancelled":
        return <Ban size={15} />;

      default:
        return <Package size={15} />;
    }
  }

  function formatStatus(status: string) {
    return status.replaceAll("_", " ");
  }

  function formatDate(date: string | null) {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not available";
    }

    return parsedDate.toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  // Check whether an active loan is overdue
  function isOverdue(request: LoanRequest) {
    if (
      request.status !== "checked_out" ||
      !request.due_at
    ) {
      return false;
    }

    return new Date(request.due_at).getTime() < Date.now();
  }

  const pendingCount = requests.filter(
    (request) => request.status === "pending"
  ).length;

  const approvedCount = requests.filter(
    (request) => request.status === "approved"
  ).length;

  const checkedOutCount = requests.filter(
    (request) => request.status === "checked_out"
  ).length;

  const returnedCount = requests.filter(
    (request) => request.status === "returned"
  ).length;

  const overdueCount = requests.filter(isOverdue).length;

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-6xl">

        {/* Back Navigation */}
        <Link
          href="/employee/dashboard"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-blue-600"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end"
        >
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
              Employee Workspace
            </p>

            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              My Requests
            </h1>

            <p className="mt-2 text-slate-500">
              Track your equipment requests, active loans and return history.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </motion.div>

        {successMessage && (
          <p role="status" className="sticky top-24 z-40 mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {successMessage}
          </p>
        )}

        {/* Cancellation Error */}
        {cancelError && (
          <div role="alert" className="sticky top-24 z-40 mb-6 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{cancelError}</span>

            <button
              type="button"
              onClick={() => setCancelError("")}
              className="font-semibold hover:text-red-900"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Statistics */}
        {!loading && !error && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
          >
            <StatCard
              title="Total Requests"
              count={requests.length}
              icon={<ClipboardList size={22} />}
              color="blue"
            />

            <StatCard
              title="Pending"
              count={pendingCount}
              icon={<Clock size={22} />}
              color="amber"
            />

            <StatCard
              title="Approved"
              count={approvedCount}
              icon={<CheckCircle2 size={22} />}
              color="indigo"
            />

            <StatCard
              title="Checked Out"
              count={checkedOutCount}
              icon={<PackageCheck size={22} />}
              color="purple"
            />

            <StatCard
              title="Returned"
              count={returnedCount}
              icon={<Package size={22} />}
              color="emerald"
            />
          </motion.div>
        )}

        {/* Overdue Notice */}
        {!loading && !error && overdueCount > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
          >
            <AlertTriangle className="shrink-0 text-red-600" size={22} />

            <div>
              <p className="font-semibold text-red-700">
                Overdue Equipment
              </p>

              <p className="mt-1 text-sm text-red-600">
                You have {overdueCount} checked-out equipment
                {overdueCount > 1 ? " items" : " item"} past its due date.
              </p>
            </div>
          </motion.div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center gap-3 py-16 text-slate-500">
            <RefreshCw className="animate-spin" size={22} />
            Loading your requests...
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-red-200 bg-red-50 p-6"
          >
            <div className="flex items-center gap-3 text-red-700">
              <XCircle size={22} />

              <h2 className="font-semibold">
                Unable to load requests
              </h2>
            </div>

            <p className="mt-2 text-sm text-red-600">
              {error}
            </p>

            <button
              onClick={handleRefresh}
              className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
            >
              Try Again
            </button>
          </motion.div>
        )}

        {/* Empty State */}
        {!loading && !error && requests.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm"
          >
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <ClipboardList size={32} />
            </div>

            <h2 className="text-xl font-bold text-slate-900">
              No Requests Yet
            </h2>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
              You haven't submitted any equipment requests yet.
              Browse available equipment to create your first request.
            </p>

            <Link
              href="/employee/equipment"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <Laptop size={17} />
              Browse Equipment
            </Link>
          </motion.div>
        )}

        {/* Request History */}
        {!loading && !error && requests.length > 0 && (
          <>
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                <ClipboardList size={22} />
              </div>

              <div>
                <h2 className="font-semibold text-slate-900">
                  Request History
                </h2>

                <p className="text-sm text-slate-500">
                  {requests.length} total requests
                </p>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <AnimatePresence>
                {requests.map((request, index) => (
                  <motion.div
                    key={request.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: index * 0.07 }}
                    whileHover={{ y: -4 }}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-lg"
                  >
                    {/* Card Header */}
                    <div className="mb-6 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-slate-500">
                        <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
                          <Package size={19} />
                        </div>

                        <span className="text-sm font-bold text-slate-700">
                          Request #{request.id}
                        </span>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${getStatusStyle(
                          request.status
                        )}`}
                      >
                        {getStatusIcon(request.status)}
                        {formatStatus(request.status)}
                      </span>
                    </div>

                    {/* Equipment */}
                    <div className="mb-5 rounded-xl bg-slate-50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Equipment
                      </p>

                      <h3 className="mt-2 text-lg font-bold text-slate-900">
                        {request.equipment_name}
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        {request.asset_tag}
                      </p>
                    </div>

                    {/* Request Note */}
                    <div className="mb-5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Request Note
                      </p>

                      <p className="mt-2 text-sm leading-6 text-slate-600">
                        {request.note || "No note provided."}
                      </p>
                    </div>

                    {/* Request Information */}
                    <div className="space-y-3 border-t border-slate-100 pt-4">
                      <InfoRow
                        icon={<CalendarDays size={16} />}
                        label="Requested"
                        value={formatDate(request.requested_at)}
                      />

                      {request.approved_at && (
                        <InfoRow
                          icon={<CheckCircle2 size={16} />}
                          label="Approved On"
                          value={formatDate(request.approved_at)}
                          color="blue"
                        />
                      )}
                    </div>

                    {/* APPROVED DETAILS */}
                    {request.status === "approved" && (
                      <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4">
                        <div className="flex items-center gap-2 font-semibold text-blue-700">
                          <CalendarCheck size={18} />
                          Equipment Approved
                        </div>

                        <p className="mt-2 text-sm leading-6 text-blue-600">
                          Your request has been approved. You can coordinate
                          with staff for equipment pickup.
                        </p>

                        {request.due_at && (
                          <div className="mt-3 border-t border-blue-100 pt-3">
                            <InfoRow
                              icon={<Clock size={16} />}
                              label="Due Date"
                              value={formatDate(request.due_at)}
                              color="blue"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {/* CHECKED OUT DETAILS */}
                    {request.status === "checked_out" && (
                      <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
                        <div className="flex items-center gap-2 font-semibold text-indigo-700">
                          <PackageCheck size={19} />
                          Equipment Checked Out
                        </div>

                        <p className="mt-2 text-sm leading-6 text-indigo-600">
                          This equipment has been issued to you.
                          Please return it by the due date.
                        </p>

                        <div className="mt-4 space-y-3 border-t border-indigo-100 pt-3">
                          <InfoRow
                            icon={<CalendarCheck size={16} />}
                            label="Picked Up On"
                            value={formatDate(request.picked_up_at)}
                            color="indigo"
                          />

                          <InfoRow
                            icon={<CalendarDays size={16} />}
                            label="Due Date"
                            value={formatDate(request.due_at)}
                            color="indigo"
                          />
                        </div>

                        {isOverdue(request) ? (
                          <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
                            <AlertTriangle size={17} />
                            This equipment is overdue!
                          </div>
                        ) : (
                          <div className="mt-4 flex items-center gap-2 rounded-lg bg-white/70 p-3 text-sm font-medium text-indigo-700">
                            <Timer size={17} />
                            Equipment is currently with you.
                          </div>
                        )}
                      </div>
                    )}

                    {/* RETURNED DETAILS */}
                    {request.status === "returned" && (
                      <div className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                        <div className="flex items-center gap-2 font-semibold text-emerald-700">
                          <CheckCircle2 size={19} />
                          Equipment Successfully Returned
                        </div>

                        <p className="mt-2 text-sm leading-6 text-emerald-600">
                          This loan has been completed and the equipment
                          has been returned.
                        </p>

                        <div className="mt-4 space-y-3 border-t border-emerald-100 pt-3">
                          <InfoRow
                            icon={<CalendarCheck size={16} />}
                            label="Picked Up On"
                            value={formatDate(request.picked_up_at)}
                            color="emerald"
                          />

                          <InfoRow
                            icon={<Clock size={16} />}
                            label="Due Date"
                            value={formatDate(request.due_at)}
                            color="emerald"
                          />

                          <InfoRow
                            icon={<PackageCheck size={16} />}
                            label="Returned On"
                            value={formatDate(request.returned_at)}
                            color="emerald"
                          />
                        </div>

                        {request.return_condition_note && (
                          <div className="mt-4 rounded-lg border border-emerald-200 bg-white/70 p-3">
                            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                              Return Condition
                            </p>

                            <p className="mt-2 text-sm leading-6 text-emerald-700">
                              {request.return_condition_note}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Rejection Reason */}
                    {request.rejection_reason && (
                      <div className="mt-5 rounded-xl border border-red-100 bg-red-50 p-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-red-700">
                          Rejection Reason
                        </p>

                        <p className="mt-2 text-sm leading-6 text-red-600">
                          {request.rejection_reason}
                        </p>
                      </div>
                    )}

                    {/* Cancellation Reason */}
                    {request.cancellation_reason && (
                      <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                          Cancellation Reason
                        </p>

                        <p className="mt-2 text-sm leading-6 text-slate-600">
                          {request.cancellation_reason}
                        </p>
                      </div>
                    )}

                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <button
                        type="button"
                        onClick={() => toggleUpdates(request.id)}
                        className="text-sm font-semibold text-blue-600 hover:text-blue-800"
                      >
                        {updates?.id === request.id ? "Hide updates" : "View updates"}
                      </button>
                      {updates?.id === request.id && (
                        <div className="mt-3 rounded-xl bg-slate-50 p-4">
                          <HistoryList entries={updates.entries} />
                        </div>
                      )}
                    </div>

                    {/* Employees can cancel their own requests before pickup. */}
                    {(request.status === "pending" || request.status === "approved") && (
                      <div className="mt-6 border-t border-slate-100 pt-5">
                        <button
                          type="button"
                          onClick={() => handleCancelRequest(request.id)}
                          disabled={cancellingId === request.id}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 transition hover:border-red-300 hover:bg-red-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {cancellingId === request.id ? (
                            <>
                              <RefreshCw
                                size={17}
                                className="animate-spin"
                              />
                              Cancelling...
                            </>
                          ) : (
                            <>
                              <Ban size={17} />
                              Cancel Request
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

// Reusable Information Row
function InfoRow({
  icon,
  label,
  value,
  color = "slate",
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color?: "slate" | "blue" | "indigo" | "emerald";
}) {
  const colors = {
    slate: "text-slate-500",
    blue: "text-blue-600",
    indigo: "text-indigo-600",
    emerald: "text-emerald-600",
  };

  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className={`flex items-center gap-2 ${colors[color]}`}>
        {icon}
        {label}
      </span>

      <span className="text-right font-medium text-slate-700">
        {value}
      </span>
    </div>
  );
}

// Reusable Statistics Card
function StatCard({
  title,
  count,
  icon,
  color,
}: {
  title: string;
  count: number;
  icon: React.ReactNode;
  color: "blue" | "amber" | "indigo" | "emerald" | "purple";
}) {
  const colorStyles = {
    blue: "bg-blue-50 text-blue-600",
    amber: "bg-amber-50 text-amber-600",
    indigo: "bg-indigo-50 text-indigo-600",
    emerald: "bg-emerald-50 text-emerald-600",
    purple: "bg-purple-50 text-purple-600",
  };

  return (
    <motion.div
      whileHover={{ y: -3 }}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">
          {title}
        </p>

        <div className={`rounded-xl p-3 ${colorStyles[color]}`}>
          {icon}
        </div>
      </div>

      <p className="mt-4 text-3xl font-bold text-slate-900">
        {count}
      </p>
    </motion.div>
  );
}
