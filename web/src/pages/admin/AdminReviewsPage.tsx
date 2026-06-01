import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Star, Trash2 } from "lucide-react";
import { adminApi } from "@/api/endpoints";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Spinner } from "@/components/ui/Spinner";
import { EmptyState } from "@/components/ui/EmptyState";
import { StarRating } from "@/components/ui/StarRating";
import { formatDateTime } from "@/lib/format";
import type { Review } from "@/types/api";

export default function AdminReviewsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [confirmDelete, setConfirmDelete] = useState<Review | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "reviews", page],
    queryFn: () => adminApi.listReviews(page, 20),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminApi.deleteReview(id),
    onSuccess: () => {
      toast.success("Đã xoá đánh giá");
      void qc.invalidateQueries({ queryKey: ["admin", "reviews"] });
      setConfirmDelete(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink-900 dark:text-cream-100">
          Kiểm duyệt <span className="italic text-blush-gradient">đánh giá</span>
        </h1>
        <p className="text-sm text-ink-600 dark:text-cream-200/70 mt-1">
          Xem tất cả review trên hệ thống và xoá nội dung spam/không phù hợp.
        </p>
      </div>

      <div className="rounded-2xl bg-white dark:bg-plum-800 border border-cream-200 dark:border-plum-700 shadow-soft overflow-hidden">
        {isLoading ? (
          <div className="py-16 flex justify-center"><Spinner className="h-8 w-8" /></div>
        ) : !data || data.data.length === 0 ? (
          <EmptyState icon={<Star className="h-8 w-8" />} title="Chưa có đánh giá" />
        ) : (
          <>
            <ul className="divide-y divide-cream-200 dark:divide-plum-700">
              {data.data.map((r) => (
                <li key={r.id} className="p-5 hover:bg-cream-50 dark:hover:bg-plum-700/30 transition-colors">
                  <div className="flex items-start gap-4">
                    <span className="w-10 h-10 rounded-full bg-gradient-blush text-white flex items-center justify-center text-sm font-bold flex-shrink-0">
                      {(r.user_name || "U").charAt(0).toUpperCase()}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-1">
                        <p className="font-semibold text-ink-900 dark:text-cream-100">{r.user_name || "Người dùng"}</p>
                        <StarRating value={r.rating} size="sm" readOnly />
                        <span className="text-xs text-ink-500 dark:text-cream-200/60">
                          {formatDateTime(r.created_at)}
                        </span>
                      </div>
                      <p className="text-xs text-ink-500 dark:text-cream-200/60 mb-1.5">
                        Dịch vụ <span className="font-medium text-blush-600 dark:text-blush-300">#{r.service_id}</span>
                      </p>
                      {r.comment && (
                        <p className="text-sm text-ink-700 dark:text-cream-200/90 whitespace-pre-line">{r.comment}</p>
                      )}
                    </div>
                    <button
                      onClick={() => setConfirmDelete(r)}
                      className="p-2 rounded-md text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 flex-shrink-0"
                      aria-label="Xoá đánh giá"
                      title="Xoá đánh giá spam/không phù hợp"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            {data.meta.total_pages > 1 && (
              <div className="p-4 border-t border-cream-200 dark:border-plum-700">
                <Pagination page={page} totalPages={data.meta.total_pages} onPageChange={setPage} />
              </div>
            )}
          </>
        )}
      </div>

      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Xác nhận xoá đánh giá"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmDelete(null)}>Hủy</Button>
            <Button
              variant="danger"
              loading={deleteMutation.isPending}
              onClick={() => confirmDelete && deleteMutation.mutate(confirmDelete.id)}
            >
              Xoá
            </Button>
          </div>
        }
      >
        <p className="text-ink-700 dark:text-cream-200">
          Xoá đánh giá của <strong>{confirmDelete?.user_name}</strong> ({confirmDelete?.rating} sao)?
        </p>
      </Modal>
    </div>
  );
}
