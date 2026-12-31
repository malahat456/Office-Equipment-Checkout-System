"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { createLoanRequest, Equipment, getEquipmentItem } from "@/lib/api";
import { formatStatus, statusStyle } from "@/lib/format";

export default function EmployeeItemPage() {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<Equipment | null>(null);
  const [loadError, setLoadError] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [requestError, setRequestError] = useState("");
  const [requested, setRequested] = useState(false);

  const loadItem = useCallback(async () => {
    try {
      setItem(await getEquipmentItem(id));
      setLoadError("");
    } catch (err) {
      setItem(null);
      setLoadError(
        err instanceof Error ? err.message : "Unable to load this item."
      );
    }
  }, [id]);

  // Runs just after the effect, so the effect itself does not set state.
  useEffect(() => {
    void Promise.resolve().then(() => loadItem());
  }, [loadItem]);

  async function handleRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!item) return;

    setSubmitting(true);
    setRequestError("");

    try {
      await createLoanRequest(item.id, note.trim());
      setRequested(true);
    } catch (err) {
      setRequestError(
        err instanceof Error ? err.message : "Request submission failed."
      );
    } finally {
      // Show the current availability whether or not the request succeeded.
      await loadItem();
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/employee/equipment"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-blue-600"
        >
          <ArrowLeft size={18} />
          Back to Catalog
        </Link>

        {requestError && (
          <p role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
            {requestError}
          </p>
        )}

        {loadError ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {loadError}
          </p>
        ) : !item ? (
          <p className="text-slate-500">Loading item...</p>
        ) : (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {item.asset_tag}
                </p>
                <h1 className="mt-2 text-3xl font-bold text-slate-900">
                  {item.name}
                </h1>
                <p className="mt-2 text-sm capitalize text-blue-600">
                  {item.category}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle(item.status)}`}
              >
                {formatStatus(item.status)}
              </span>
            </div>

            <p className="mt-6 text-sm leading-6 text-slate-600">
              {item.description || "No description available."}
            </p>

            <div className="mt-6 border-t border-slate-100 pt-6">
              {requested ? (
                <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                  <p className="font-semibold">
                    Request submitted. Its status is Pending.
                  </p>
                  <Link href="/employee/requests" className="mt-2 inline-block font-semibold underline">
                    View in My Requests
                  </Link>
                </div>
              ) : item.status !== "available" ? (
                <p className="rounded-xl bg-slate-100 p-4 text-sm font-medium text-slate-600">
                  This item is {formatStatus(item.status)} and cannot be
                  requested right now.
                </p>
              ) : (
                <form onSubmit={handleRequest} className="space-y-3">
                  <label htmlFor="note" className="block text-sm font-semibold text-slate-700">
                    Note (optional)
                  </label>
                  <textarea
                    id="note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={3}
                    className="w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                  >
                    {submitting ? "Submitting..." : "Request this item"}
                  </button>
                </form>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
