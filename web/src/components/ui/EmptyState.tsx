import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="text-center py-12 px-4">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-cream-200 dark:bg-plum-700 text-ink-400 dark:text-cream-200/60 mb-4">
        {icon ?? <Inbox className="h-8 w-8" />}
      </div>
      <h3 className="font-display text-lg font-semibold text-ink-900 dark:text-cream-100 mb-1">{title}</h3>
      {description && <p className="text-sm text-ink-500 dark:text-cream-200/70 max-w-sm mx-auto">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
