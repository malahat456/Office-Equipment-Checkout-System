export function formatDate(date: string | null) {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatStatus(status: string) {
  return status === "maintenance"
    ? "under maintenance"
    : status.replaceAll("_", " ");
}

export function statusStyle(status: string) {
  switch (status) {
    case "available":
      return "bg-emerald-50 text-emerald-700";
    case "reserved":
      return "bg-blue-50 text-blue-700";
    case "checked_out":
      return "bg-purple-50 text-purple-700";
    case "maintenance":
      return "bg-amber-50 text-amber-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}
