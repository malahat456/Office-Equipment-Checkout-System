
"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";

import {
  ArrowLeft,
  ClipboardList,
  RefreshCw,
  Search,
  CalendarDays,
  CheckCircle2,
  Clock,
  XCircle,
  Package,
  Activity,
  Filter,
  X,
  CalendarCheck,
  PackageCheck,
  AlertTriangle,
  Timer,
  Ban,
  Truck,
  RotateCcw,
  ShieldCheck,
  Loader2,
} from "lucide-react";

import {
  getAllRequests,
  LoanRequest,
  approveLoanRequest,
  rejectLoanRequest,
  cancelLoanRequest,
  pickupLoanRequest,
  returnLoanRequest,
  getRequestHistory,
  RequestHistoryEntry,
} from "@/lib/api";
import { formatStatus, isOverdue } from "@/lib/format";

type StatusFilter =
  | "all"
  | "pending"
  | "approved"
  | "rejected"
  | "checked_out"
  | "overdue"
  | "returned"
  | "cancelled";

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

// Current local time in the format a datetime-local input expects.
function getCurrentDateTime() {
  const now = new Date();

  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

function getDefaultDueDate() {
  const date = new Date();
  date.setDate(date.getDate() + 7);

  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}

function InfoRow({
  icon,
  label,
  value,
  color = "slate",
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color?: "slate" | "blue" | "purple" | "emerald" | "red";
}) {
  const colors = {
    slate: "text-slate-500",
    blue: "text-blue-600",
    purple: "text-purple-600",
    emerald: "text-emerald-600",
    red: "text-red-600",
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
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

export default function StaffRequestsPage() {
  return (
    <Suspense>
      <StaffRequests />
    </Suspense>
  );
}

function StaffRequests() {
  const searchParams = useSearchParams();
  const [requests, setRequests] = useState<LoanRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  const [successMessage, setSuccessMessage] = useState("");
  const [actionError, setActionError] = useState("");

  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const [rejectingRequest, setRejectingRequest] = useState<number | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const [cancellingRequest, setCancellingRequest] = useState<number | null>(null);
  const [cancellationReason, setCancellationReason] = useState("");

  const [checkoutRequest, setCheckoutRequest] = useState<number | null>(null);
  const [dueAt, setDueAt] = useState(getDefaultDueDate());

  const [returnRequest, setReturnRequest] = useState<number | null>(null);
  const [returnCondition, setReturnCondition] = useState("");
  const [damaged, setDamaged] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  // Dashboard links open the list already filtered, e.g. ?status=overdue.
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() => {
    const status = searchParams.get("status");
    return status === "checked_out" || status === "overdue" ? status : "all";
  });
  const [openHistoryId, setOpenHistoryId] = useState<number | null>(null);
  const [history, setHistory] = useState<RequestHistoryEntry[] | null>(null);
  const [historyError, setHistoryError] = useState("");

  // Load requests without browser reload
  const loadRequests = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const data = await getAllRequests();

      setRequests([...data]);
      setLastUpdated(new Date());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load loan requests"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Runs just after the effect, so the effect itself does not set state.
  useEffect(() => {
    void Promise.resolve().then(() => loadRequests());
  }, [loadRequests]);

  // Statistics
  const stats = useMemo(() => ({
    total: requests.length,
    pending: requests.filter((r) => r.status === "pending").length,
    approved: requests.filter((r) => r.status === "approved").length,
    rejected: requests.filter((r) => r.status === "rejected").length,
    checkedOut: requests.filter((r) => r.status === "checked_out").length,
    returned: requests.filter((r) => r.status === "returned").length,
    cancelled: requests.filter((r) => r.status === "cancelled").length,
    overdue: requests.filter(isOverdue).length,
  }), [requests]);

  // Approve
  async function handleApprove(requestId: number) {
    setActionLoading(requestId);
    setSuccessMessage("");
    setActionError("");

    try {
      const data = await approveLoanRequest(requestId);

      setSuccessMessage(data.message || "Request approved successfully.");
      await loadRequests(true);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Approval failed"
      );
      await loadRequests(true);
    } finally {
      setActionLoading(null);
    }
  }

  // Reject
  async function handleReject(requestId: number) {
    if (!rejectionReason.trim()) {
      setActionError("Please enter a rejection reason.");
      return;
    }

    setActionLoading(requestId);
    setActionError("");
    setSuccessMessage("");

    try {
      const data = await rejectLoanRequest(
        requestId,
        rejectionReason.trim()
      );

      setSuccessMessage(data.message || "Request rejected successfully.");

      setRejectingRequest(null);
      setRejectionReason("");

      await loadRequests(true);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Rejection failed"
      );
      await loadRequests(true);
    } finally {
      setActionLoading(null);
    }
  }

  // Cancel a request or reservation before pickup
  async function handleCancelRequest(requestId: number) {
    if (!cancellationReason.trim()) {
      setActionError("Please enter a cancellation reason.");
      return;
    }

    setActionLoading(requestId);
    setActionError("");
    setSuccessMessage("");

    try {
      const data = await cancelLoanRequest(
        requestId,
        cancellationReason.trim()
      );

      setSuccessMessage(data.message || "Request cancelled successfully.");
      setCancellingRequest(null);
      setCancellationReason("");

      await loadRequests(true);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Cancellation failed"
      );
      await loadRequests(true);
    } finally {
      setActionLoading(null);
    }
  }

  // Checkout / Pickup
  async function handleCheckout(requestId: number) {
    if (!dueAt) {
      setActionError("Please select an equipment due date.");
      return;
    }

    const selectedDate = new Date(dueAt);

    if (Number.isNaN(selectedDate.getTime()) || selectedDate <= new Date()) {
      setActionError("Due date must be in the future.");
      return;
    }

    setActionLoading(requestId);
    setActionError("");
    setSuccessMessage("");

    try {
      // datetime-local is converted to ISO with timezone information.
      const dueDateISO = selectedDate.toISOString();

      const data = await pickupLoanRequest(requestId, dueDateISO);

      setSuccessMessage(
        data.message || "Equipment checked out successfully."
      );

      setCheckoutRequest(null);
      setDueAt(getDefaultDueDate());

      await loadRequests(true);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Checkout failed"
      );
      await loadRequests(true);
    } finally {
      setActionLoading(null);
    }
  }

  // Return equipment
  async function handleReturn(requestId: number) {
    setActionLoading(requestId);
    setActionError("");
    setSuccessMessage("");

    try {
      const data = await returnLoanRequest(
        requestId,
        returnCondition.trim(),
        damaged
      );

      setSuccessMessage(
        data.message || "Equipment returned successfully."
      );

      setReturnRequest(null);
      setReturnCondition("");
      setDamaged(false);

      await loadRequests(true);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Return failed"
      );
      await loadRequests(true);
    } finally {
      setActionLoading(null);
    }
  }

  // Search and filters
  const filteredRequests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return requests.filter((request) => {
      const matchesSearch =
        String(request.id).includes(query) ||
        String(request.employee).includes(query) ||
        (request.employee_name || "").toLowerCase().includes(query) ||
        (request.employee_email || "").toLowerCase().includes(query) ||
        String(request.equipment).includes(query) ||
        (request.asset_tag || "").toLowerCase().includes(query) ||
        (request.equipment_name || "").toLowerCase().includes(query) ||
        (request.note || "").toLowerCase().includes(query) ||
        (request.rejection_reason || "").toLowerCase().includes(query) ||
        (request.cancellation_reason || "").toLowerCase().includes(query) ||
        (request.return_condition_note || "").toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "overdue"
          ? isOverdue(request)
          : request.status === statusFilter);

      return matchesSearch && matchesStatus;
    });
  }, [requests, searchQuery, statusFilter]);


  function toggleHistory(requestId: number) {
    setHistory(null);
    setHistoryError("");
    setOpenHistoryId(openHistoryId === requestId ? null : requestId);
  }

  // Load the open history, and reload it whenever the requests change so it
  // includes the action that was just taken.
  useEffect(() => {
    if (openHistoryId === null) return;

    let ignore = false;

    getRequestHistory(openHistoryId)
      .then((entries) => {
        if (ignore) return;
        setHistory(entries);
        setHistoryError("");
      })
      .catch((err) => {
        if (ignore) return;
        setHistoryError(
          err instanceof Error ? err.message : "Unable to load history."
        );
      });

    return () => {
      ignore = true;
    };
  }, [openHistoryId, requests]);

  function getStatusStyle(status: string) {
    switch (status) {
      case "pending":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "approved":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "rejected":
        return "bg-red-50 text-red-700 border-red-200";
      case "checked_out":
        return "bg-purple-50 text-purple-700 border-purple-200";
      case "returned":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "cancelled":
        return "bg-slate-100 text-slate-600 border-slate-200";
      default:
        return "bg-slate-100 text-slate-600 border-slate-200";
    }
  }

  const statCards = [
    { title: "Total Requests", value: stats.total, icon: ClipboardList, color: "bg-indigo-50 text-indigo-600", filter: "all" as StatusFilter },
    { title: "Pending", value: stats.pending, icon: Clock, color: "bg-amber-50 text-amber-600", filter: "pending" as StatusFilter },
    { title: "Approved", value: stats.approved, icon: CheckCircle2, color: "bg-blue-50 text-blue-600", filter: "approved" as StatusFilter },
    { title: "Rejected", value: stats.rejected, icon: XCircle, color: "bg-red-50 text-red-600", filter: "rejected" as StatusFilter },
    { title: "Checked Out", value: stats.checkedOut, icon: PackageCheck, color: "bg-purple-50 text-purple-600", filter: "checked_out" as StatusFilter },
    { title: "Overdue", value: stats.overdue, icon: AlertTriangle, color: "bg-red-50 text-red-600", filter: "overdue" as StatusFilter },
    { title: "Returned", value: stats.returned, icon: Package, color: "bg-emerald-50 text-emerald-600", filter: "returned" as StatusFilter },
    { title: "Cancelled", value: stats.cancelled, icon: Ban, color: "bg-slate-100 text-slate-600", filter: "cancelled" as StatusFilter },
  ];

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-7xl">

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
          className="mb-4 flex flex-col justify-between gap-5 sm:flex-row sm:items-center"
        >
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
              Staff Workspace
            </p>

            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              Loan Requests
            </h1>

            <p className="mt-2 text-slate-500">
              Review requests, checkout equipment and manage returns.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadRequests(true)}
            disabled={refreshing || loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-indigo-50 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={17} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </motion.div>

        <div className="mb-6">
          <p className="text-xs text-slate-400">
            {lastUpdated
              ? `Last updated: ${lastUpdated.toLocaleTimeString()}`
              : "Waiting for data..."}
          </p>
        </div>

        {/* Statistics */}
        {!loading && !error && (
          <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {statCards.map((stat, index) => {
              const Icon = stat.icon;

              return (
                <motion.button
                  key={stat.title}
                  type="button"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  whileHover={{ y: -3 }}
                  onClick={() => setStatusFilter(stat.filter)}
                  className={`rounded-2xl border bg-white p-5 text-left shadow-sm transition hover:shadow-md ${
                    statusFilter === stat.filter
                      ? "border-indigo-400 ring-2 ring-indigo-100"
                      : "border-slate-200"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-slate-500">
                        {stat.title}
                      </p>
                      <h2 className="mt-2 text-3xl font-bold text-slate-900">
                        {stat.value}
                      </h2>
                    </div>

                    <div className={`rounded-xl p-3 ${stat.color}`}>
                      <Icon size={23} />
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}

        {/* Overdue alert */}
        {!loading && !error && stats.overdue > 0 && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
            <AlertTriangle className="shrink-0 text-red-600" size={22} />
            <div>
              <p className="font-semibold text-red-700">Overdue Equipment</p>
              <p className="mt-1 text-sm text-red-600">
                {stats.overdue} active loan{stats.overdue === 1 ? " is" : "s are"} past its due date.
              </p>
              <button
                type="button"
                onClick={() => setStatusFilter("overdue")}
                className="mt-1 text-sm font-semibold text-red-700 underline"
              >
                View overdue loans
              </button>
            </div>
          </div>
        )}

        {/* Success message */}
        <AnimatePresence>
          {successMessage && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="sticky top-24 z-40 mb-6 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700"
            >
              <span>{successMessage}</span>
              <button type="button" onClick={() => setSuccessMessage("")}>
                <X size={18} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error message */}
        <AnimatePresence>
          {(error || actionError) && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="sticky top-24 z-40 mb-6 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
            >
              <span>{error || actionError}</span>
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setActionError("");
                }}
              >
                <X size={18} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Requests */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                All Employee Requests
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {filteredRequests.length} of {requests.length} requests
              </p>
            </div>

            <div className="rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-600">
              {stats.pending} Pending Actions
            </div>
          </div>

          {/* Search and filter */}
          <div className="mb-6 grid gap-3 md:grid-cols-[1fr_220px]">
            <div className="relative">
              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search request ID, employee name, email, asset tag or note..."
                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-12 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div className="relative">
              <Filter
                size={17}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="checked_out">Checked Out</option>
                <option value="overdue">Overdue</option>
                <option value="returned">Returned</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center rounded-xl bg-slate-50 p-12 text-slate-500">
              <RefreshCw size={28} className="mb-3 animate-spin text-indigo-500" />
              <p className="text-sm font-medium">Loading loan requests...</p>
            </div>
          ) : requests.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
              <ClipboardList size={40} className="mx-auto mb-4 text-slate-400" />
              <h3 className="font-semibold text-slate-800">No Loan Requests</h3>
              <p className="mt-2 text-sm text-slate-500">
                Employee requests will appear here.
              </p>
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
              <Search size={36} className="mx-auto mb-3 text-slate-400" />
              <h3 className="font-semibold text-slate-800">No Matching Requests</h3>
              <p className="mt-2 text-sm text-slate-500">
                Try another search or change the status filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                }}
                className="mt-4 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {filteredRequests.map((request, index) => (
                <motion.div
                  key={request.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  whileHover={{ y: -3 }}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
                >
                  {/* Card header */}
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                        <ClipboardList size={22} />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900">
                          Request #{request.id}
                        </h3>
                        <p className="text-xs text-slate-500">
                          Employee request
                        </p>
                      </div>
                    </div>

                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${getStatusStyle(request.status)}`}>
                      {request.status.replaceAll("_", " ")}
                    </span>
                  </div>

                  {/* Employee / Equipment */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">Employee</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {request.employee_name || `#${request.employee}`}
                      </p>
                      {request.employee_email && <p className="mt-1 text-xs text-slate-500">{request.employee_email}</p>}
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">Asset Tag</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {request.asset_tag || `Equipment #${request.equipment}`}
                      </p>
                      {request.equipment_name && <p className="mt-1 text-xs text-slate-500">{request.equipment_name}</p>}
                      {request.equipment_status && (
                        <p className="mt-1 text-xs text-slate-500">
                          Item is now: <span className="font-semibold capitalize">{formatStatus(request.equipment_status)}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Request note */}
                  <div className="mt-4">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Request Note
                    </p>
                    <p className="text-sm leading-6 text-slate-600">
                      {request.note || "No note provided."}
                    </p>
                  </div>

                  {/* Lifecycle timeline */}
                  <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                    <InfoRow
                      icon={<CalendarDays size={16} />}
                      label="Requested On"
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

                    {request.picked_up_at && (
                      <InfoRow
                        icon={<PackageCheck size={16} />}
                        label="Picked Up On"
                        value={formatDate(request.picked_up_at)}
                        color="purple"
                      />
                    )}

                    {request.due_at && (
                      <InfoRow
                        icon={<Clock size={16} />}
                        label="Due Date"
                        value={formatDate(request.due_at)}
                        color={isOverdue(request) ? "red" : "slate"}
                      />
                    )}

                    {request.returned_at && (
                      <InfoRow
                        icon={<CalendarCheck size={16} />}
                        label="Returned On"
                        value={formatDate(request.returned_at)}
                        color="emerald"
                      />
                    )}

                    {request.processed_by && (
                      <InfoRow
                        icon={<ShieldCheck size={16} />}
                        label="Processed By"
                        value={request.processed_by_name || `Staff #${request.processed_by}`}
                      />
                    )}
                  </div>

                  {/* Approved details */}
                  {request.status === "approved" && (
                    <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4">
                      <div className="flex items-center gap-2 font-semibold text-blue-700">
                        <CheckCircle2 size={19} />
                        Request Approved
                      </div>
                      <p className="mt-2 text-sm leading-6 text-blue-600">
                        The request is approved. Hand over the equipment to the employee and record its due date using Checkout.
                      </p>
                    </div>
                  )}

                  {/* Checked out details */}
                  {request.status === "checked_out" && (
                    <div className="mt-5 rounded-xl border border-purple-100 bg-purple-50 p-4">
                      <div className="flex items-center gap-2 font-semibold text-purple-700">
                        <PackageCheck size={19} />
                        Equipment Checked Out
                      </div>
                      <p className="mt-2 text-sm leading-6 text-purple-600">
                        This equipment has been issued to the employee and is currently in use.
                      </p>

                      {isOverdue(request) ? (
                        <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
                          <AlertTriangle size={17} />
                          Overdue - Return date has passed!
                        </div>
                      ) : (
                        <div className="mt-4 flex items-center gap-2 rounded-lg bg-white/70 p-3 text-sm font-medium text-purple-700">
                          <Timer size={17} />
                          Equipment is currently with employee.
                        </div>
                      )}
                    </div>
                  )}

                  {/* Returned details */}
                  {request.status === "returned" && (
                    <div className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                      <div className="flex items-center gap-2 font-semibold text-emerald-700">
                        <CheckCircle2 size={19} />
                        Equipment Successfully Returned
                      </div>
                      <p className="mt-2 text-sm leading-6 text-emerald-600">
                        This loan has been completed.
                      </p>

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

                  {/* Rejection reason */}
                  {request.status === "rejected" && (
                    <div className="mt-5 rounded-xl border border-red-100 bg-red-50 p-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-red-700">
                        Rejection Reason
                      </p>
                      <p className="mt-2 text-sm leading-6 text-red-600">
                        {request.rejection_reason || "No rejection reason provided."}
                      </p>
                    </div>
                  )}

                  {/* Cancellation reason */}
                  {request.status === "cancelled" && (
                    <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-center gap-2 font-semibold text-slate-700">
                        <Ban size={17} />
                        Request Cancelled
                      </div>
                      <p className="mt-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                        Cancellation Reason
                      </p>
                      <p className="mt-2 text-sm leading-6 text-slate-600">
                        {request.cancellation_reason || "No cancellation reason provided."}
                      </p>
                    </div>
                  )}

                  {/* Pending actions */}
                  {request.status === "pending" && (
                    <div className="mt-5 border-t border-slate-100 pt-5">
                      {rejectingRequest === request.id ? (
                        <div className="space-y-3">
                          <label className="block text-sm font-semibold text-slate-700">
                            Reason for Rejection
                          </label>
                          <textarea
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            placeholder="Explain why this request is being rejected..."
                            rows={3}
                            className="w-full resize-none rounded-xl border border-slate-200 p-3 text-sm text-slate-700 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100"
                          />
                          <button
                            type="button"
                            onClick={() => handleReject(request.id)}
                            disabled={actionLoading === request.id}
                            className="w-full rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                          >
                            {actionLoading === request.id ? "Processing..." : "Confirm Rejection"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRejectingRequest(null);
                              setRejectionReason("");
                              setActionError("");
                            }}
                            disabled={actionLoading === request.id}
                            className="w-full rounded-xl px-4 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex gap-3">
                          <button
                            type="button"
                            onClick={() => handleApprove(request.id)}
                            disabled={actionLoading === request.id}
                            className="flex-1 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                          >
                            {actionLoading === request.id ? "Processing..." : "Approve"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRejectingRequest(request.id);
                              setRejectionReason("");
                              setActionError("");
                            }}
                            disabled={actionLoading === request.id}
                            className="flex-1 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Checkout action */}
                  {request.status === "approved" && (
                    <div className="mt-5 border-t border-slate-100 pt-5">
                      {checkoutRequest === request.id ? (
                        <div className="space-y-4 rounded-xl border border-blue-100 bg-blue-50 p-4">
                          <div className="flex items-center gap-2 font-semibold text-blue-800">
                            <Truck size={19} />
                            Checkout Equipment
                          </div>

                          <p className="text-sm text-blue-700">
                            Confirm that the equipment is being handed over to {request.employee_name || `Employee #${request.employee}`}.
                          </p>

                          <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700">
                              Equipment Due Date
                            </label>
                            <input
                              type="datetime-local"
                              value={dueAt}
                              min={getCurrentDateTime()}
                              onChange={(e) => setDueAt(e.target.value)}
                              className="w-full rounded-xl border border-blue-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => handleCheckout(request.id)}
                            disabled={actionLoading === request.id || !dueAt}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {actionLoading === request.id ? (
                              <><Loader2 size={17} className="animate-spin" /> Processing...</>
                            ) : (
                              <><PackageCheck size={17} /> Confirm Checkout</>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setCheckoutRequest(null);
                              setDueAt(getDefaultDueDate());
                              setActionError("");
                            }}
                            disabled={actionLoading === request.id}
                            className="w-full rounded-xl px-4 py-2 text-sm font-medium text-slate-500 transition hover:bg-white"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setCheckoutRequest(request.id);
                            setDueAt(getDefaultDueDate());
                            setActionError("");
                          }}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                        >
                          <Truck size={18} />
                          Checkout / Mark as Picked Up
                        </button>
                      )}
                    </div>
                  )}

                  {/* Cancel before pickup */}
                  {((request.status === "approved" && checkoutRequest !== request.id) ||
                    (request.status === "pending" && rejectingRequest !== request.id)) && (
                    <div className="mt-3">
                      {cancellingRequest === request.id ? (
                        <div className="space-y-3 rounded-xl border border-red-100 bg-red-50 p-4">
                          <label
                            htmlFor={`cancel-reason-${request.id}`}
                            className="block text-sm font-semibold text-slate-700"
                          >
                            Reason for Cancellation
                          </label>
                          <textarea
                            id={`cancel-reason-${request.id}`}
                            value={cancellationReason}
                            onChange={(e) => setCancellationReason(e.target.value)}
                            placeholder="Explain why this request is being cancelled. The employee will see this."
                            rows={3}
                            className="w-full resize-none rounded-xl border border-red-200 bg-white p-3 text-sm text-slate-700 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100"
                          />
                          <button
                            type="button"
                            onClick={() => handleCancelRequest(request.id)}
                            disabled={actionLoading === request.id}
                            className="w-full rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                          >
                            {actionLoading === request.id ? "Processing..." : "Confirm Cancellation"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCancellingRequest(null);
                              setCancellationReason("");
                              setActionError("");
                            }}
                            disabled={actionLoading === request.id}
                            className="w-full rounded-xl px-4 py-2 text-sm font-medium text-slate-500 transition hover:bg-white"
                          >
                            Keep Request
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setCancellingRequest(request.id);
                            setCancellationReason("");
                            setActionError("");
                          }}
                          className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-100"
                        >
                          <Ban size={18} />
                          {request.status === "approved" ? "Cancel Reservation" : "Cancel Request"}
                        </button>
                      )}
                    </div>
                  )}

                  {/* Return action */}
                  {request.status === "checked_out" && (
                    <div className="mt-5 border-t border-slate-100 pt-5">
                      {returnRequest === request.id ? (
                        <div className="space-y-4 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                          <div className="flex items-center gap-2 font-semibold text-emerald-800">
                            <RotateCcw size={19} />
                            Return Equipment
                          </div>

                          <p className="text-sm text-emerald-700">
                            Inspect the equipment and record its condition before confirming the return.
                          </p>

                          <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700">
                              Equipment Return Condition (optional)
                            </label>
                            <textarea
                              value={returnCondition}
                              onChange={(e) => setReturnCondition(e.target.value)}
                              placeholder="Optional: describe the returned equipment condition..."
                              rows={4}
                              className="w-full resize-none rounded-xl border border-emerald-200 bg-white p-3 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                            />
                          </div>

                          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-emerald-200 bg-white p-3">
                            <input
                              type="checkbox"
                              checked={damaged}
                              onChange={(e) => setDamaged(e.target.checked)}
                              className="mt-1 h-4 w-4 accent-red-600"
                            />
                            <span>
                              <span className="block text-sm font-semibold text-slate-800">
                                Equipment is damaged
                              </span>
                              <span className="mt-1 block text-xs text-slate-500">
                                If selected, equipment status will become Maintenance instead of Available.
                              </span>
                            </span>
                          </label>

                          {damaged && (
                            <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                              <AlertTriangle size={17} />
                              Equipment will be sent to maintenance.
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => handleReturn(request.id)}
                            disabled={actionLoading === request.id}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {actionLoading === request.id ? (
                              <><Loader2 size={17} className="animate-spin" /> Processing...</>
                            ) : (
                              <><CheckCircle2 size={17} /> Confirm Return</>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setReturnRequest(null);
                              setReturnCondition("");
                              setDamaged(false);
                              setActionError("");
                            }}
                            disabled={actionLoading === request.id}
                            className="w-full rounded-xl px-4 py-2 text-sm font-medium text-slate-500 transition hover:bg-white"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setReturnRequest(request.id);
                            setReturnCondition("");
                            setDamaged(false);
                            setActionError("");
                          }}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
                        >
                          <RotateCcw size={18} />
                          Mark as Returned
                        </button>
                      )}
                    </div>
                  )}



                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <button type="button" onClick={() => toggleHistory(request.id)}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800">
                      <Activity size={16} />
                      {openHistoryId === request.id ? "Hide activity history" : "View activity history"}
                    </button>
                    {openHistoryId === request.id && (
                      <div className="mt-3 space-y-3 rounded-xl bg-slate-50 p-4">
                        {historyError ? (
                          <p role="alert" className="text-sm text-red-600">{historyError}</p>
                        ) : history === null ? (
                          <p className="text-sm text-slate-500">Loading history...</p>
                        ) : history.length === 0 ? (
                          <p className="text-sm text-slate-500">No history entries found.</p>
                        ) : history.map((entry) => (
                          <div key={entry.id} className="border-l-2 border-indigo-200 pl-3">
                            <p className="text-sm font-semibold capitalize text-slate-800">{String(entry.action).replaceAll("_", " ")}</p>
                            <p className="text-xs text-slate-500">{entry.performed_by_name || "Unknown user"} · {formatDate(entry.created_at)}</p>
                            {entry.details && <p className="mt-1 text-sm text-slate-600">{entry.details}</p>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* No action */}
                  {["rejected", "returned", "cancelled"].includes(request.status) && (
                    <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs font-medium text-slate-400">
                      <Activity size={15} />
                      No pending action required
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
