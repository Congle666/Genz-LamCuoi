import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Search, Trash2, Users } from "lucide-react";
import { adminApi } from "@/api/endpoints";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Spinner } from "@/components/ui/Spinner";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatVND, formatDate } from "@/lib/format";
import type { AdminUserRow, Role } from "@/types/api";

const roleOptions: Array<{ value: Role; label: string; description: string }> = [
  { value: "user", label: "Khách hàng", description: "Đặt dịch vụ, tạo dự án cưới" },
  { value: "staff", label: "Nhân viên", description: "Chấm công, xem lương" },
  { value: "leader", label: "Trưởng nhóm", description: "Duyệt timesheet team" },
  { value: "admin", label: "Quản trị viên", description: "Toàn quyền hệ thống" },
];

const roleBadgeClass: Record<Role, string> = {
  user:   "bg-ink-100     dark:bg-plum-700        text-ink-700      dark:text-ink-200",
  staff:  "bg-sage-100    dark:bg-sage-900/40     text-sage-700     dark:text-sage-300",
  leader: "bg-gold-100    dark:bg-gold-900/40     text-gold-700     dark:text-gold-300",
  admin:  "bg-blush-100   dark:bg-blush-900/40    text-blush-700    dark:text-blush-300",
};

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<AdminUserRow | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "users", page, q],
    queryFn: () => adminApi.listUsers(page, 20, q || undefined, "user"),
  });

  const roleMutation = useMutation({
    mutationFn: (args: { id: number; role: Role }) => adminApi.updateUserRole(args.id, args.role),
    onSuccess: (_, vars) => {
      const lbl = roleOptions.find((o) => o.value === vars.role)?.label ?? vars.role;
      toast.success(`Đã đổi quyền sang "${lbl}"`);
      void qc.invalidateQueries({ queryKey: ["admin", "users"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminApi.deleteUser(id),
    onSuccess: () => {
      toast.success("Đã xoá người dùng");
      void qc.invalidateQueries({ queryKey: ["admin", "users"] });
      setConfirmDelete(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink-900 dark:text-cream-100">
          Quản lý <span className="italic text-blush-gradient">người dùng</span>
        </h1>
        <p className="text-sm text-ink-600 dark:text-cream-200/70 mt-1">
          Xem, đổi quyền và xoá tài khoản trên hệ thống.
        </p>
      </div>

      <div className="rounded-2xl bg-white dark:bg-plum-800 border border-cream-200 dark:border-plum-700 shadow-soft overflow-hidden">
        <div className="p-4 border-b border-cream-200 dark:border-plum-700">
          <Input
            leftIcon={<Search className="h-4 w-4" />}
            placeholder="Tìm theo email, tên, SDT..."
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>

        {isLoading ? (
          <div className="py-16 flex justify-center"><Spinner className="h-8 w-8" /></div>
        ) : !data || data.data.length === 0 ? (
          <EmptyState icon={<Users className="h-8 w-8" />} title="Không có người dùng" description="Thử đổi từ khoá tìm kiếm." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wider text-ink-500 dark:text-cream-200/60 bg-cream-50 dark:bg-plum-900/40">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Người dùng</th>
                    <th className="px-4 py-3 font-semibold">Liên hệ</th>
                    <th className="px-4 py-3 font-semibold">Vai trò</th>
                    <th className="px-4 py-3 font-semibold text-right">Dự án</th>
                    <th className="px-4 py-3 font-semibold text-right">Ngân sách</th>
                    <th className="px-4 py-3 font-semibold">Ngày tạo</th>
                    <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200 dark:divide-plum-700">
                  {data.data.map((u) => (
                    <tr key={u.id} className="hover:bg-cream-50 dark:hover:bg-plum-700/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="w-9 h-9 rounded-full bg-gradient-blush text-white flex items-center justify-center text-sm font-bold">
                            {u.name.charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-ink-900 dark:text-cream-100 truncate">{u.name}</p>
                            <p className="text-xs text-ink-500 dark:text-cream-200/60 truncate">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-ink-600 dark:text-cream-200/80">{u.phone || "—"}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <span className={`inline-flex w-fit items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${roleBadgeClass[u.role]}`}>
                            {roleOptions.find((r) => r.value === u.role)?.label ?? u.role}
                          </span>
                          <select
                            value={u.role}
                            onChange={(e) => roleMutation.mutate({ id: u.id, role: e.target.value as Role })}
                            className="text-xs px-2 py-1 rounded-lg border border-cream-300 dark:border-plum-700 bg-white dark:bg-plum-900 text-ink-700 dark:text-cream-200 focus:outline-none focus:ring-2 focus:ring-blush-400 cursor-pointer"
                            aria-label="Đổi vai trò"
                          >
                            {roleOptions.map((r) => (
                              <option key={r.value} value={r.value}>{r.label}</option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-medium">{u.projects_count}</td>
                      <td className="px-4 py-3 text-right text-gold-600 dark:text-gold-300 font-semibold">
                        {u.total_budget > 0 ? formatVND(u.total_budget) : "—"}
                      </td>
                      <td className="px-4 py-3 text-ink-600 dark:text-cream-200/70">{formatDate(u.created_at)}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setConfirmDelete(u)}
                          className="p-2 rounded-md text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                          aria-label="Xoá"
                          title="Xoá user"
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
        title="Xác nhận xoá"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmDelete(null)}>Hủy</Button>
            <Button
              variant="danger"
              loading={deleteMutation.isPending}
              onClick={() => confirmDelete && deleteMutation.mutate(confirmDelete.id)}
            >
              Xoá vĩnh viễn
            </Button>
          </div>
        }
      >
        <p className="text-ink-700 dark:text-cream-200">
          Xoá tài khoản <strong>"{confirmDelete?.name}"</strong> ({confirmDelete?.email})? Tất cả dự án, đánh giá, yêu thích của user sẽ bị xoá theo (CASCADE).
        </p>
        <p className="mt-3 text-xs text-red-600">⚠️ Hành động không thể hoàn tác.</p>
      </Modal>
    </div>
  );
}
