
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";

import {
  ArrowLeft,
  Laptop,
  Package,
  Plus,
  RefreshCw,
  Search,
  Pencil,
  Trash2,
  Wrench,
  X,
  CheckCircle2,
  Clock,
  Activity,
  Filter,
  AlertCircle,
} from "lucide-react";

import {
  createEquipment,
  updateEquipment,
  Equipment,
} from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const emptyForm = {
  asset_tag: "",
  name: "",
  category: "laptop",
  description: "",
};

type StatusFilter =
  | "all"
  | "available"
  | "reserved"
  | "checked_out"
  | "maintenance"
  | "retired";

export default function StaffEquipmentPage() {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");

  const [categoryFilter, setCategoryFilter] = useState("all");

  const [actionLoading, setActionLoading] =
    useState<number | null>(null);

  const [formData, setFormData] = useState(emptyForm);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] =
    useState<"success" | "error">("success");

  // Show feedback message
  const showMessage = (
    text: string,
    type: "success" | "error" = "success"
  ) => {
    setMessage(text);
    setMessageType(type);
  };

  // Fetch equipment without browser reload
  const loadEquipment = useCallback(async (isRefresh = false) => {
    if (!API_URL) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Authentication token not found.");
      }

      const response = await fetch(
        `${API_URL}/inventory/?_refresh=${Date.now()}`,
        {
          method: "GET",
          cache: "no-store",
          headers: {
            Authorization: `Token ${token}`,
            Accept: "application/json",
          },
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.error || data?.detail || "Failed to fetch equipment."
        );
      }

      const equipmentData = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
          ? data.results
          : null;

      if (!equipmentData) {
        throw new Error("Invalid equipment data.");
      }

      setEquipment(equipmentData);
      setLastUpdated(new Date());

    } catch (err) {
      console.error("Equipment loading failed:", err);

      if (!isRefresh) {
        showMessage(
          err instanceof Error ? err.message : "Failed to load equipment.",
          "error"
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Runs just after the effect, so the effect itself does not set state.
  useEffect(() => {
    void Promise.resolve().then(() => loadEquipment());
  }, [loadEquipment]);

  // Equipment statistics
  const stats = useMemo(() => {
    return {
      total: equipment.length,
      available: equipment.filter(
        (item) => item.status === "available"
      ).length,
      reserved: equipment.filter(
        (item) => item.status === "reserved"
      ).length,
      checkedOut: equipment.filter(
        (item) => item.status === "checked_out"
      ).length,
      maintenance: equipment.filter(
        (item) => item.status === "maintenance"
      ).length,
      retired: equipment.filter(
        (item) => item.status === "retired"
      ).length,
    };
  }, [equipment]);

  function openAddForm() {
    setEditingId(null);
    setFormData(emptyForm);
    setShowForm(true);
    setMessage("");
  }

  function handleEdit(item: Equipment) {
    setEditingId(item.id);

    setFormData({
      asset_tag: item.asset_tag,
      name: item.name,
      category: item.category,
      description: item.description || "",
    });

    setShowForm(true);
    setMessage("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function closeForm() {
    if (submitting) return;

    setShowForm(false);
    setEditingId(null);
    setFormData(emptyForm);
  }

  // Create or Update Equipment
  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (submitting) return;

    setSubmitting(true);
    setMessage("");

    try {
      if (editingId !== null) {
        await updateEquipment(editingId, formData);
        showMessage("Equipment updated successfully.");
      } else {
        await createEquipment(formData);
        showMessage("Equipment created successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setFormData(emptyForm);

      await loadEquipment(true);

    } catch (err) {
      console.error("Equipment save failed:", err);

      showMessage(
        err instanceof Error ? err.message : "Equipment save failed.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  }

  // Retire or Move Equipment to Maintenance
  async function handleEquipmentAction(
    equipmentId: number,
    action: "retire" | "maintenance"
  ) {
    const actionLabel =
      action === "retire"
        ? "retire this equipment"
        : "move this equipment to maintenance";

    if (!window.confirm(`Are you sure you want to ${actionLabel}?`)) {
      return;
    }

    setActionLoading(equipmentId);
    setMessage("");

    try {
      const token = localStorage.getItem("token");

      if (!token || !API_URL) {
        throw new Error("Authentication or API configuration missing.");
      }

      const response = await fetch(
        `${API_URL}/inventory/${equipmentId}/${action}/`,
        {
          method: action === "retire" ? "DELETE" : "POST",
          headers: {
            Authorization: `Token ${token}`,
            Accept: "application/json",
          },
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.error || data?.detail || "Equipment action failed."
        );
      }

      showMessage(
        action === "retire"
          ? "Equipment retired successfully."
          : "Equipment moved to maintenance successfully."
      );

      await loadEquipment(true);

    } catch (err) {
      console.error("Equipment action failed:", err);

      showMessage(
        err instanceof Error ? err.message : "Equipment action failed.",
        "error"
      );
    } finally {
      setActionLoading(null);
    }
  }

  // Mark Maintenance Equipment as Available
  async function handleMarkAvailable(equipmentId: number) {
    const confirmed = window.confirm(
      "Have you completed the repair or inspection? Mark this equipment as available?"
    );

    if (!confirmed) return;

    setActionLoading(equipmentId);
    setMessage("");

    try {
      const token = localStorage.getItem("token");

      if (!token || !API_URL) {
        throw new Error("Authentication or API configuration missing.");
      }

      const response = await fetch(
        `${API_URL}/inventory/${equipmentId}/available/`,
        {
          method: "POST",
          headers: {
            Authorization: `Token ${token}`,
            Accept: "application/json",
          },
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.error ||
          data?.detail ||
          "Could not mark equipment as available."
        );
      }

      showMessage("Equipment marked as available successfully.");

      await loadEquipment(true);

    } catch (err) {
      console.error("Mark available failed:", err);

      showMessage(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
        "error"
      );
    } finally {
      setActionLoading(null);
    }
  }

  // Search and Filter
  const filteredEquipment = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();

    return equipment.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(query) ||
        item.asset_tag.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        (item.description || "").toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        item.status === statusFilter;

      const matchesCategory =
        categoryFilter === "all" || item.category === categoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [equipment, searchQuery, statusFilter, categoryFilter]);

  function getStatusStyle(status: string) {
    switch (status) {
      case "available":
        return "bg-green-100 text-green-700";
      case "reserved":
        return "bg-blue-100 text-blue-700";
      case "checked_out":
        return "bg-purple-100 text-purple-700";
      case "maintenance":
        return "bg-amber-100 text-amber-700";
      case "retired":
        return "bg-slate-200 text-slate-600";
      default:
        return "bg-slate-100 text-slate-600";
    }
  }

  const statCards = [
    {
      title: "Total Assets",
      value: stats.total,
      icon: Package,
      color: "bg-indigo-50 text-indigo-600",
      filter: "all" as StatusFilter,
    },
    {
      title: "Available",
      value: stats.available,
      icon: CheckCircle2,
      color: "bg-green-50 text-green-600",
      filter: "available" as StatusFilter,
    },
    {
      title: "Reserved",
      value: stats.reserved,
      icon: Clock,
      color: "bg-blue-50 text-blue-600",
      filter: "reserved" as StatusFilter,
    },
    {
      title: "Checked Out",
      value: stats.checkedOut,
      icon: Activity,
      color: "bg-purple-50 text-purple-600",
      filter: "checked_out" as StatusFilter,
    },
    {
      title: "Maintenance",
      value: stats.maintenance,
      icon: Wrench,
      color: "bg-amber-50 text-amber-600",
      filter: "maintenance" as StatusFilter,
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
              Equipment Management
            </h1>

            <p className="mt-2 text-slate-500">
              Monitor, organize and manage workplace equipment.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 hover:shadow-md"
          >
            <Plus size={18} />
            Add Equipment
          </button>
        </motion.div>

        {/* Feedback Message */}
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className={`sticky top-24 z-40 mb-6 flex items-center gap-3 rounded-xl border p-4 text-sm font-medium ${
              messageType === "success"
                ? "border-green-200 bg-green-50 text-green-700"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {messageType === "success" ? (
              <CheckCircle2 size={19} />
            ) : (
              <AlertCircle size={19} />
            )}
            <span>{message}</span>

            <button
              type="button"
              onClick={() => setMessage("")}
              className="ml-auto rounded-lg p-1 transition hover:bg-black/5"
              aria-label="Dismiss message"
            >
              <X size={17} />
            </button>
          </motion.div>
        )}

        {/* Statistics */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {statCards.map((stat, index) => {
            const Icon = stat.icon;

            return (
              <motion.button
                key={stat.title}
                type="button"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.06 }}
                whileHover={{ y: -3 }}
                onClick={() => setStatusFilter(stat.filter)}
                className={`rounded-2xl border bg-white p-5 text-left shadow-sm transition hover:shadow-md ${
                  statusFilter === stat.filter
                    ? "border-indigo-400 ring-2 ring-indigo-100"
                    : "border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between">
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

        {/* Add / Edit Form */}
        {showForm && (
          <motion.form
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            onSubmit={handleSubmit}
            className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                {editingId !== null
                  ? "Edit Equipment"
                  : "Add New Equipment"}
              </h2>

              <button
                type="button"
                onClick={closeForm}
                disabled={submitting}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Asset Tag
                </label>

                <input
                  type="text"
                  required
                  value={formData.asset_tag}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      asset_tag: e.target.value,
                    })
                  }
                  placeholder="e.g. LAP-004"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Equipment Name
                </label>

                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      name: e.target.value,
                    })
                  }
                  placeholder="e.g. Dell Latitude Laptop"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Category
                </label>

                <select
                  required
                  aria-label="Category"
                  value={formData.category}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      category: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                >
                  <option value="laptop">Laptop</option>
                  <option value="monitor">Monitor</option>
                  <option value="projector">Projector</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Description
                </label>

                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      description: e.target.value,
                    })
                  }
                  placeholder="Enter equipment details..."
                  className="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting
                  ? "Saving..."
                  : editingId !== null
                    ? "Update Equipment"
                    : "Create Equipment"}
              </button>

              <button
                type="button"
                onClick={closeForm}
                disabled={submitting}
                className="rounded-xl border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </motion.form>
        )}

        {/* Equipment List */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">

          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                All Equipment
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                View and manage your registered workplace assets.
              </p>

              {lastUpdated && (
                <p className="mt-2 text-xs text-slate-400">
                  Last updated: {lastUpdated.toLocaleTimeString()}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-600">
                {filteredEquipment.length} / {equipment.length} Assets
              </span>

              <button
                type="button"
                onClick={() => void loadEquipment(true)}
                disabled={loading || refreshing}
                title="Refresh equipment"
                aria-label="Refresh equipment"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-indigo-50 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw
                  size={17}
                  className={refreshing ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </div>
          </div>

          {/* Search and Status Filter */}
          <div className="mb-6 grid gap-3 md:grid-cols-[1fr_200px_200px]">
            <div className="relative">
              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, asset tag, category or description..."
                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-12 pr-4 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="all">All Categories</option>
              <option value="laptop">Laptop</option>
              <option value="monitor">Monitor</option>
              <option value="projector">Projector</option>
              <option value="other">Other</option>
            </select>

            <div className="relative">
              <Filter
                size={17}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as StatusFilter)
                }
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="all">All Statuses</option>
                <option value="available">Available</option>
                <option value="reserved">Reserved</option>
                <option value="checked_out">Checked Out</option>
                <option value="maintenance">Maintenance</option>
                <option value="retired">Retired</option>
              </select>
            </div>
          </div>

          {/* Loading */}
          {loading ? (
            <div className="flex flex-col items-center justify-center rounded-xl bg-slate-50 p-12 text-slate-500">
              <RefreshCw
                size={28}
                className="mb-3 animate-spin text-indigo-500"
              />

              <p className="text-sm font-medium">
                Loading equipment...
              </p>
            </div>
          ) : filteredEquipment.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
              <Package
                size={40}
                className="mx-auto mb-3 text-slate-400"
              />

              <h3 className="font-semibold text-slate-800">
                {searchQuery || statusFilter !== "all" || categoryFilter !== "all"
                  ? "No Matching Equipment"
                  : "No Equipment Found"}
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                {searchQuery || statusFilter !== "all" || categoryFilter !== "all"
                  ? "Try changing your search or filters."
                  : "Add your first equipment using the Add Equipment button."}
              </p>

              {(searchQuery || statusFilter !== "all" || categoryFilter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("all");
                    setCategoryFilter("all");
                  }}
                  className="mt-4 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredEquipment.map((item, index) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  whileHover={{ y: -4 }}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-lg"
                >
                  <div className="mb-4 flex items-start justify-between">
                    <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                      <Laptop size={24} />
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyle(item.status)}`}
                    >
                      {item.status.replace("_", " ")}
                    </span>
                  </div>

                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                    {item.asset_tag}
                  </p>

                  <h3 className="mt-2 text-lg font-bold text-slate-900">
                    {item.name}
                  </h3>

                  <p className="mt-1 text-sm capitalize text-slate-500">
                    {item.category}
                  </p>

                  <p className="mt-4 min-h-12 text-sm leading-6 text-slate-600">
                    {item.description || "No description available."}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">

                    <Link
                      href={`/staff/equipment/${item.id}`}
                      className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200"
                    >
                      <Clock size={15} />
                      History
                    </Link>

                    {/* Edit */}
                    <button
                      type="button"
                      onClick={() => handleEdit(item)}
                      disabled={actionLoading === item.id || submitting}
                      className="inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50"
                    >
                      <Pencil size={15} />
                      Edit
                    </button>

                    {/* Mark Available - Maintenance Only */}
                    {item.status === "maintenance" && (
                      <button
                        type="button"
                        onClick={() => handleMarkAvailable(item.id)}
                        disabled={actionLoading === item.id || submitting}
                        className="inline-flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2 text-xs font-semibold text-green-700 transition hover:bg-green-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <CheckCircle2 size={15} />

                        {actionLoading === item.id
                          ? "Processing..."
                          : "Mark Available"}
                      </button>
                    )}

                    {/* Move to Maintenance */}
                    {item.status === "available" && (
                      <button
                        type="button"
                        onClick={() =>
                          handleEquipmentAction(item.id, "maintenance")
                        }
                        disabled={actionLoading === item.id || submitting}
                        className="inline-flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 transition hover:bg-amber-100 disabled:opacity-50"
                      >
                        <Wrench size={15} />

                        {actionLoading === item.id
                          ? "Processing..."
                          : "Maintenance"}
                      </button>
                    )}

                    {/* Retire */}
                    {item.status !== "reserved" &&
                      item.status !== "checked_out" &&
                      item.status !== "retired" && (
                        <button
                          type="button"
                          onClick={() =>
                            handleEquipmentAction(item.id, "retire")
                          }
                          disabled={actionLoading === item.id || submitting}
                          className="inline-flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                        >
                          <Trash2 size={15} />

                          {actionLoading === item.id
                            ? "Processing..."
                            : "Retire"}
                        </button>
                      )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
