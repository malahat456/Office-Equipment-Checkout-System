
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";

import {
  ArrowLeft,
  Package,
  Laptop,
  Monitor,
  Search,
  RefreshCw,
  CheckCircle2,
  Wrench,
  Archive,
  Boxes,
} from "lucide-react";

import { getEquipment, Equipment } from "@/lib/api";

type StatusFilter =
  | "all"
  | "available"
  | "reserved"
  | "checked_out"
  | "maintenance"
  | "retired";

const filters: { label: string; value: StatusFilter }[] = [
  { label: "All", value: "all" },
  { label: "Available", value: "available" },
  { label: "Reserved", value: "reserved" },
  { label: "Checked Out", value: "checked_out" },
  { label: "Maintenance", value: "maintenance" },
  { label: "Retired", value: "retired" },
];

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

function getStatusStyle(status: string) {
  switch (status) {
    case "available":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "reserved":
      return "border-blue-200 bg-blue-50 text-blue-700";
    case "checked_out":
      return "border-purple-200 bg-purple-50 text-purple-700";
    case "maintenance":
      return "border-amber-200 bg-amber-50 text-amber-700";
    case "retired":
      return "border-slate-200 bg-slate-100 text-slate-600";
    default:
      return "border-slate-200 bg-slate-100 text-slate-600";
  }
}

export default function StaffInventoryPage() {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] =
    useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const loadInventory = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const data = await getEquipment();
      setEquipment([...data]);
      setLastUpdated(new Date());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load inventory."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Runs just after the effect, so the effect itself does not set state.
  useEffect(() => {
    void Promise.resolve().then(() => loadInventory());
  }, [loadInventory]);

  const availableCount = equipment.filter(
    (item) => item.status === "available"
  ).length;

  const reservedCount = equipment.filter(
    (item) => item.status === "reserved"
  ).length;

  const checkedOutCount = equipment.filter(
    (item) => item.status === "checked_out"
  ).length;

  const maintenanceCount = equipment.filter(
    (item) => item.status === "maintenance"
  ).length;

  const retiredCount = equipment.filter(
    (item) => item.status === "retired"
  ).length;

  const filteredEquipment = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return equipment.filter((item) => {
      const matchesStatus =
        activeFilter === "all" || item.status === activeFilter;

      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.asset_tag.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        String(item.id).includes(query);

      const matchesCategory =
        categoryFilter === "all" || item.category === categoryFilter;

      return matchesStatus && matchesSearch && matchesCategory;
    });
  }, [equipment, searchQuery, activeFilter, categoryFilter]);

  const stats = [
    {
      title: "Total Equipment",
      value: equipment.length,
      description: "All inventory items",
      icon: Boxes,
      style: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Available",
      value: availableCount,
      description: "Ready to be requested",
      icon: CheckCircle2,
      style: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Checked Out",
      value: checkedOutCount,
      description: "Currently with employees",
      icon: Laptop,
      style: "bg-purple-50 text-purple-600",
    },
    {
      title: "Maintenance",
      value: maintenanceCount,
      description: "Temporarily unavailable",
      icon: Wrench,
      style: "bg-amber-50 text-amber-600",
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
              Inventory
            </h1>

            <p className="mt-2 text-slate-500">
              Monitor equipment availability and current status.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/staff/equipment"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-indigo-50 hover:text-indigo-600"
            >
              <Package size={17} />
              Manage Equipment
            </Link>

            <button
              type="button"
              onClick={() => loadInventory(true)}
              disabled={refreshing || loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-indigo-50 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={refreshing ? "animate-spin" : ""}
              />
              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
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
                <div className="inline-flex rounded-xl p-3">
                  <span className={`rounded-xl p-3 ${stat.style}`}>
                    <Icon size={23} />
                  </span>
                </div>

                <p className="mt-4 text-sm font-medium text-slate-500">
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

        {/* Additional Status Summary */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                <Monitor size={21} />
              </div>
              <div>
                <p className="text-sm text-slate-500">Reserved</p>
                <p className="text-xl font-bold text-slate-900">
                  {loading ? "—" : reservedCount}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                <Wrench size={21} />
              </div>
              <div>
                <p className="text-sm text-slate-500">Under Maintenance</p>
                <p className="text-xl font-bold text-slate-900">
                  {loading ? "—" : maintenanceCount}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-slate-100 p-3 text-slate-600">
                <Archive size={21} />
              </div>
              <div>
                <p className="text-sm text-slate-500">Retired</p>
                <p className="text-xl font-bold text-slate-900">
                  {loading ? "—" : retiredCount}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Inventory List */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Equipment Inventory
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Complete overview of registered equipment.
              </p>
            </div>

            <span className="w-fit rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-600">
              {filteredEquipment.length} Items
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
              placeholder="Search by equipment name, asset tag, category or ID..."
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-12 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="mb-5 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:w-60"
          >
            <option value="all">All Categories</option>
            <option value="laptop">Laptop</option>
            <option value="monitor">Monitor</option>
            <option value="projector">Projector</option>
            <option value="other">Other</option>
          </select>

          {/* Status Filters */}
          <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
            {filters.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => setActiveFilter(filter.value)}
                className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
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
          <p className="mb-5 text-xs text-slate-400">
            {lastUpdated
              ? `Last updated: ${lastUpdated.toLocaleTimeString()}`
              : "Waiting for inventory data..."}
          </p>

          {/* Loading */}
          {loading ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-12 text-center">
              <RefreshCw
                size={30}
                className="mx-auto mb-3 animate-spin text-indigo-500"
              />
              <p className="text-sm font-medium text-slate-500">
                Loading inventory...
              </p>
            </div>
          ) : filteredEquipment.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
              <Package
                size={38}
                className="mx-auto mb-3 text-slate-400"
              />
              <h3 className="font-semibold text-slate-800">
                No Equipment Found
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Try changing your search or filters.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredEquipment.map((item, index) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index * 0.04, 0.3) }}
                  whileHover={{ y: -3 }}
                  className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-200 hover:shadow-md"
                >
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                      <Laptop size={23} />
                    </div>

                    <span
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${getStatusStyle(item.status)}`}
                    >
                      {formatStatus(item.status)}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">
                    <Link
                      href={`/staff/equipment/${item.id}`}
                      className="hover:text-indigo-600 hover:underline"
                    >
                      {item.name}
                    </Link>
                  </h3>

                  <p className="mt-1 text-sm font-medium text-indigo-600">
                    {item.asset_tag}
                  </p>

                  <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm text-slate-500">
                        Category
                      </span>
                      <span className="text-sm font-semibold capitalize text-slate-800">
                        {item.category}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm text-slate-500">
                        Equipment ID
                      </span>
                      <span className="text-sm font-semibold text-slate-800">
                        #{item.id}
                      </span>
                    </div>
                  </div>

                  {item.description && (
                    <p className="mt-4 line-clamp-2 text-sm leading-6 text-slate-500">
                      {item.description}
                    </p>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </section>

        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-400">
          <Package size={14} />
          EquipTrack Inventory Monitoring
        </div>
      </div>
    </main>
  );
}
