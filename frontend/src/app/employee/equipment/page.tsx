
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  Laptop,
  Package,
  RefreshCw,
  Send,
  CheckCircle2,
  Search,
  X,
} from "lucide-react";

import {
  getEquipment,
  Equipment,
  createLoanRequest,
} from "@/lib/api";

export default function EquipmentPage() {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedEquipment, setSelectedEquipment] =
    useState<number | null>(null);

  const [note, setNote] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [requestError, setRequestError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");

  // Load equipment from backend
  const loadEquipment = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getEquipment();

      setEquipment(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load equipment."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Load equipment when page opens
  // Runs just after the effect, so the effect itself does not set state.
  useEffect(() => {
    void Promise.resolve().then(() => loadEquipment());
  }, [loadEquipment]);

  // Refresh without browser reload
  async function handleRefresh() {
    await loadEquipment();
  }

  // Submit equipment request
  async function handleRequest(equipmentId: number) {
    setSubmitting(true);
    setRequestError("");
    setRequestMessage("");

    try {
      await createLoanRequest(equipmentId, note.trim());

      setRequestMessage(
        "Request submitted. Its status is Pending. Track it in My Requests."
      );

      setNote("");
      setSelectedEquipment(null);

      // Refresh equipment after successful request
      await loadEquipment();
    } catch (err) {
      setRequestError(
        err instanceof Error
          ? err.message
          : "Request submission failed."
      );
      // Availability may have changed since the catalog was loaded.
      await loadEquipment();
    } finally {
      setSubmitting(false);
    }
  }

  // Search equipment
  const filteredEquipment = equipment.filter((item) => {
    const query = searchQuery.toLowerCase();

    return (
      item.name.toLowerCase().includes(query) ||
      item.asset_tag.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query)
    ) &&
    (categoryFilter === "all" || item.category === categoryFilter) &&
    (availabilityFilter === "all" || item.status === availabilityFilter);
  });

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

        {/* Page Header */}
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
              Browse Equipment
            </h1>

            <p className="mt-2 text-slate-500">
              Browse workplace equipment, check availability and submit requests.
            </p>
          </div>

          {/* Refresh Button */}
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

        {/* Available Equipment Summary */}
        {!loading && !error && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 flex items-center gap-4 rounded-2xl border border-blue-100 bg-blue-50 p-5"
          >
            <div className="rounded-xl bg-white p-3 text-blue-600 shadow-sm">
              <Package size={24} />
            </div>

            <div>
              <p className="text-sm text-blue-700">
                Available Equipment
              </p>

              <p className="text-2xl font-bold text-slate-900">
                {equipment.filter((item) => item.status === "available").length}
              </p>
              <p className="mt-1 text-xs text-blue-600">
                {equipment.length} items in the catalog
              </p>
            </div>
          </motion.div>
        )}

        {/* Success Message */}
        <AnimatePresence>
          {requestMessage && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="sticky top-24 z-40 mb-6 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700"
            >
              <CheckCircle2 size={20} />
              {requestMessage}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Request Error */}
        <AnimatePresence>
          {requestError && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="sticky top-24 z-40 mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
            >
              {requestError}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center gap-3 py-16 text-slate-500">
            <RefreshCw className="animate-spin" size={22} />
            Loading equipment catalog...
          </div>
        )}

        {/* Page Error */}
        {error && !loading && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-600">
            <p className="font-semibold">
              Unable to load equipment
            </p>

            <p className="mt-1 text-sm">{error}</p>

            <button
              onClick={handleRefresh}
              className="mt-3 text-sm font-semibold underline"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Search */}
        {!loading && !error && equipment.length > 0 && (
          <div className="relative mb-6">
            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by equipment name, asset tag or category..."
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-12 pr-4 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        )}
        {!loading && !error && equipment.length > 0 && (
          <div className="mb-6 grid gap-3 sm:grid-cols-2">
            <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
              <option value="all">All categories</option>
              <option value="laptop">Laptop</option>
              <option value="monitor">Monitor</option>
              <option value="projector">Projector</option>
              <option value="other">Other</option>
            </select>
            <select value={availabilityFilter} onChange={e => setAvailabilityFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
              <option value="all">All availability</option>
              <option value="available">Available</option>
              <option value="reserved">Reserved</option>
              <option value="checked_out">Checked out</option>
              <option value="maintenance">Under maintenance</option>
            </select>
          </div>
        )}

        {/* No Equipment */}
        {!loading && !error && equipment.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm"
          >
            <Package
              size={44}
              className="mx-auto mb-4 text-slate-400"
            />

            <h2 className="text-lg font-semibold text-slate-800">
              No Equipment Found
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              There is no equipment in the catalog yet.
              Please check again later.
            </p>
          </motion.div>
        )}

        {/* No Search Results */}
        {!loading &&
          !error &&
          equipment.length > 0 &&
          filteredEquipment.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <Search
                size={36}
                className="mx-auto mb-3 text-slate-400"
              />

              <h2 className="font-semibold text-slate-800">
                No Matching Equipment
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Try another search or change the filters.
              </p>
            </div>
          )}

        {/* Equipment Cards */}
        {!loading &&
          !error &&
          filteredEquipment.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredEquipment.map((item, index) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.08 }}
                  whileHover={{ y: -5 }}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-lg"
                >
                  {/* Card Header */}
                  <div className="mb-5 flex items-start justify-between">
                    <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                      <Laptop size={26} />
                    </div>

                    <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                      item.status === "available" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                    }`}>
                      {item.status.replaceAll("_", " ")}
                    </span>
                  </div>

                  {/* Equipment Details */}
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {item.asset_tag}
                  </p>

                  <h2 className="mt-2 text-xl font-bold text-slate-900">
                    <Link
                      href={`/employee/equipment/${item.id}`}
                      className="hover:text-blue-600 hover:underline"
                    >
                      {item.name}
                    </Link>
                  </h2>

                  <p className="mt-2 text-sm capitalize text-blue-600">
                    {item.category}
                  </p>

                  <p className="mt-4 min-h-12 text-sm leading-6 text-slate-500">
                    {item.description || "No description available."}
                  </p>

                  {/* Request Section */}
                  <div className="mt-5 border-t border-slate-100 pt-5">
                    {item.status !== "available" ? (
                      <p className="rounded-xl bg-slate-100 px-4 py-3 text-center text-sm font-medium text-slate-500">
                        This item is currently unavailable.
                      </p>
                    ) : selectedEquipment === item.id ? (
                      <div className="space-y-3">
                        <textarea
                          value={note}
                          onChange={(e) => {
                            setNote(e.target.value);
                            setRequestError("");
                          }}
                          placeholder="Optional: why do you need this equipment?"
                          rows={3}
                          className="w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />

                        <button
                          type="button"
                          onClick={() => handleRequest(item.id)}
                          disabled={submitting}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <Send size={16} />

                          {submitting
                            ? "Submitting..."
                            : "Submit Request"}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedEquipment(null);
                            setNote("");
                            setRequestError("");
                          }}
                          disabled={submitting}
                          className="w-full rounded-xl px-4 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
                        >
                          <span className="inline-flex items-center gap-2">
                            <X size={15} />
                            Cancel
                          </span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedEquipment(item.id);
                          setNote("");
                          setRequestError("");
                          setRequestMessage("");
                        }}
                        disabled={submitting}
                        className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                      >
                        Request Equipment
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
      </div>
    </main>
  );
}
