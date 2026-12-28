"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import HistoryList from "@/components/HistoryList";
import {
  Equipment,
  getEquipmentHistory,
  getEquipmentItem,
  RequestHistoryEntry,
} from "@/lib/api";
import { formatStatus, statusStyle } from "@/lib/format";

export default function StaffItemPage() {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<Equipment | null>(null);
  const [history, setHistory] = useState<RequestHistoryEntry[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    Promise.all([getEquipmentItem(id), getEquipmentHistory(id)])
      .then(([itemData, historyData]) => {
        if (ignore) return;
        setItem(itemData);
        setHistory(historyData);
      })
      .catch((err) => {
        if (ignore) return;
        setError(err instanceof Error ? err.message : "Unable to load this item.");
      });

    return () => {
      ignore = true;
    };
  }, [id]);

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/staff/equipment"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-indigo-600"
        >
          <ArrowLeft size={18} />
          Back to Equipment
        </Link>

        {error ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        ) : !item ? (
          <p className="text-slate-500">Loading item...</p>
        ) : (
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                    {item.asset_tag}
                  </p>
                  <h1 className="mt-2 text-3xl font-bold text-slate-900">
                    {item.name}
                  </h1>
                  <p className="mt-2 text-sm capitalize text-slate-500">
                    {item.category}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle(item.status)}`}
                >
                  {formatStatus(item.status)}
                </span>
              </div>
              <p className="mt-4 text-sm leading-6 text-slate-600">
                {item.description || "No description available."}
              </p>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-5 text-lg font-bold text-slate-900">
                Item History
              </h2>
              <HistoryList entries={history} showRequest />
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
