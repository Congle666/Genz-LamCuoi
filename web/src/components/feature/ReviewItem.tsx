import { User } from "lucide-react";
import type { Review } from "@/types/api";
import { StarRating } from "@/components/ui/StarRating";
import { formatDateTime } from "@/lib/format";

export function ReviewItem({ review }: { review: Review }) {
  const initial = (review.user_name || "U").trim().charAt(0).toUpperCase();
  return (
    <div className="py-4 border-b border-ink-100 last:border-0">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-accent-100 text-accent-700 flex items-center justify-center font-semibold">
          {initial || <User className="h-4 w-4" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="font-medium text-ink-900">{review.user_name || "Người dùng"}</p>
            <StarRating value={review.rating} size="sm" readOnly />
            <span className="text-xs text-ink-400">{formatDateTime(review.created_at)}</span>
          </div>
          {review.comment && (
            <p className="mt-1.5 text-sm text-ink-700 whitespace-pre-line">{review.comment}</p>
          )}
        </div>
      </div>
    </div>
  );
}
