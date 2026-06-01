import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = buildPageList(page, totalPages);

  return (
    <nav className="flex items-center justify-center gap-1" aria-label="Phân trang">
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        className="p-2 rounded-md text-ink-600 dark:text-cream-200 hover:bg-cream-100 dark:hover:bg-plum-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        aria-label="Trang trước"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {pages.map((p, idx) =>
        p === "…" ? (
          <span key={`dots-${idx}`} className="px-2 text-ink-400 dark:text-cream-200/50">
            …
          </span>
        ) : (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            className={cn(
              "min-w-9 h-9 px-3 rounded-md text-sm font-medium transition-colors",
              p === page
                ? "bg-gradient-blush text-white shadow-blush"
                : "text-ink-700 dark:text-cream-200 hover:bg-cream-100 dark:hover:bg-plum-700"
            )}
          >
            {p}
          </button>
        )
      )}
      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        className="p-2 rounded-md text-ink-600 dark:text-cream-200 hover:bg-cream-100 dark:hover:bg-plum-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        aria-label="Trang sau"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}

function buildPageList(current: number, total: number): Array<number | "…"> {
  const out: Array<number | "…"> = [];
  const push = (v: number | "…") => out.push(v);

  if (total <= 7) {
    for (let i = 1; i <= total; i++) push(i);
    return out;
  }

  push(1);
  if (current > 3) push("…");
  for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) {
    push(i);
  }
  if (current < total - 2) push("…");
  push(total);
  return out;
}
