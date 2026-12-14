import { readable } from "svelte/store";

/**
 * Wall clock used by relative labels. Without it "in 20m" never becomes "due"
 * while a page stays open.
 */
export const now = readable(Date.now(), (set) => {
  const timer = setInterval(() => set(Date.now()), 30_000);
  return () => clearInterval(timer);
});
