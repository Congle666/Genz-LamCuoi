import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Calendar, FolderKanban, MapPin, Search, Trash2 } from "lucide-react";
import { adminApi } from "@/api/endpoints";
import { Input, Select } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Pagination } from "@/components/ui/Pagination";
import { Spinner } from "@/components/ui/Spinner";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { formatDate, formatVND } from "@/lib/format";
import type { Project, ProjectStatus } from "@/types/api";

const statusOptions: Array<{ value: ProjectStatus | ""; label: string }> = [
  { value: "", label: "Tất cả trạng thái" },
  { value: "planning", label: "Đang lên kế hoạch" },
  { value: "confirmed", label: "Đã xác nhận" },
  { value: "completed", label: "Hoàn thành" },
  { value: "cancelled", label: "Đã huỷ" },
];

const statusTone: Record<ProjectStatus, "primary" | "success" | "warning" | "danger" | "gray"> = {
  planning: "gray",
  confirmed: "warning",
  completed: "success",
  cancelled: "danger",
};

export default function AdminProjectsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string>("");
  const [q, setQ] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<Project | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "projects", page, status, q],
    queryFn: () => adminApi.listProjects(page, 20, status || undefined, q || undefined),
  });

  const statusMutation = useMutation({
    mutationFn: (args: { id: number; status: ProjectStatus }) => adminApi.updateProjectStatus(args.id, args.status),
    onSuccess: () => {
      toast.success("Đã cập nhật trạng thái");
      void qc.invalidateQueries({ queryKey: ["admin", "projects"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminApi.deleteProject(id),
    onSuccess: () => {
      toast.success("Đã xoá dự án");
      void qc.invalidateQueries({ queryKey: ["admin", "projects"] });
      setConfirmDelete(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink-900 dark:text-cream-100">
          Quản lý <span className="italic text-blush-gradient">dự án cưới</span>
        </h1>
        <p className="text-sm text-ink-600 dark:text-cream-200/70 mt-1">
          Xem, cập nhật trạng thái và quản lý các dự án cưới của khách hàng.
        </p>
      </div>

      <div className="rounded-2xl bg-white dark:bg-plum-800 border border-cream-200 dark:border-plum-700 shadow-soft overflow-hidden">
        <div className="p-4 border-b border-cream-200 dark:border-plum-700 grid sm:grid-cols-[1fr_240px] gap-3">
          <Input
            leftIcon={<Search className="h-4 w-4" />}
            placeholder="Tìm theo tên dự án, địa điểm..."
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
          />
          <Select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            options={statusOptions.map((s) => ({ value: s.value || "", label: s.label }))}
          />
        </div>

        {isLoading ? (
          <div className="py-16 flex justify-center"><Spinner className="h-8 w-8" /></div>
        ) : !data || data.data.length === 0 ? (
          <EmptyState icon={<FolderKanban className="h-8 w-8" />} title="Không có dự án" />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wider text-ink-500 dark:text-cream-200/60 bg-cream-50 dark:bg-plum-900/40">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Dự án</th>
                    <th className="px-4 py-3 font-semibold">Ngày cưới</th>
                    <th className="px-4 py-3 font-semibold text-right">Ngân sách</th>
                    <th className="px-4 py-3 font-semibold">Trạng thái</th>
                    <th className="px-4 py-3 font-semibold">Tạo lúc</th>
                    <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200 dark:divide-plum-700">
                  {data.data.map((p) => (
                    <tr key={p.id} className="hover:bg-cream-50 dark:hover:bg-plum-700/30 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-ink-900 dark:text-cream-100 line-clamp-1">{p.project_name}</p>
                        {p.location && (
                          <p className="text-xs text-ink-500 dark:text-cream-200/60 mt-0.5 flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {p.location}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-ink-700 dark:text-cream-200/80">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-blush-500" />
                          {p.wedding_date ? formatDate(p.wedding_date) : "Chưa đặt"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-gold-600 dark:text-gold-300">
                        {formatVND(p.budget)}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={p.status}
                          onChange={(e) => statusMutation.mutate({ id: p.id, status: e.target.value as ProjectStatus })}
                          className="text-xs px-2 py-1 rounded-full border border-cream-300 dark:border-plum-700 bg-white dark:bg-plum-900 text-ink-700 dark:text-cream-200 focus:ring-2 focus:ring-blush-400 cursor-pointer"
                        >
                          {statusOptions.slice(1).map((s) => (
                            <option key={s.value} value={s.value}>{s.label}</option>
                          ))}
                        </select>
                        <Badge tone={statusTone[p.status]} className="ml-2 hidden lg:inline-flex">
                          {statusOptions.find((s) => s.value === p.status)?.label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-500 dark:text-cream-200/70">{formatDate(p.created_at)}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setConfirmDelete(p)}
                          className="p-2 rounded-md text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                          aria-label="Xoá"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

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
        title="Xác nhận xoá dự án"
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
          Xoá dự án <strong>"{confirmDelete?.project_name}"</strong>? Tất cả dịch vụ trong dự án sẽ bị xoá theo.
        </p>
      </Modal>
    </div>
  );
}
