import type { RequestHistoryEntry } from "@/lib/api";
import { formatDate } from "@/lib/format";

export default function HistoryList({
  entries,
  showRequest = false,
}: {
  entries: RequestHistoryEntry[];
  showRequest?: boolean;
}) {
  if (entries.length === 0) {
    return <p className="text-sm text-slate-500">No history yet.</p>;
  }

  return (
    <ol className="space-y-3">
      {entries.map((entry) => (
        <li key={entry.id} className="border-l-2 border-indigo-200 pl-3">
          <p className="text-sm font-semibold capitalize text-slate-800">
            {entry.action.replaceAll("_", " ")}
          </p>
          <p className="text-xs text-slate-500">
            {entry.performed_by_name || "Unknown user"} ·{" "}
            {formatDate(entry.created_at)}
          </p>
          {showRequest && (
            <p className="text-xs text-slate-500">
              Request #{entry.loan_request} for {entry.employee_name}
            </p>
          )}
          {entry.details && (
            <p className="mt-1 text-sm text-slate-600">{entry.details}</p>
          )}
        </li>
      ))}
    </ol>
  );
}
