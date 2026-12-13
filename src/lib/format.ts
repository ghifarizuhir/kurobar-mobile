export function formatClock(ts: number): string {
  return new Date(ts * 1000).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRelative(ts: number): string {
  const now = Math.floor(Date.now() / 1000);
  const diff = ts - now;
  if (diff >= 0) {
    if (diff < 60) return "now";
    if (diff < 3600) return `in ${Math.max(1, Math.floor(diff / 60))}m`;
    if (diff < 86400) return `in ${Math.floor(diff / 3600)}h`;
    return `in ${Math.floor(diff / 86400)}d`;
  }
  const past = Math.abs(diff);
  if (past < 60) return "just now";
  if (past < 3600) return `${Math.floor(past / 60)}m ago`;
  if (past < 86400) return `${Math.floor(past / 3600)}h ago`;
  return `${Math.floor(past / 86400)}d ago`;
}

export function dayBucket(ts: number): "overdue" | "today" | "later" {
  const now = new Date();
  const startToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const startTomorrow = startToday + 86_400_000;
  const value = ts * 1000;
  if (value < startToday + (now.getHours() * 3600 + now.getMinutes() * 60) * 1000) {
    return "overdue";
  }
  if (value < startTomorrow) return "today";
  return "later";
}

export function firstLine(text: string, max = 64): string {
  return text.split("\n")[0]?.slice(0, max) || "Untitled";
}
