import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Check, ShieldCheck, X } from "lucide-react";
import { payrollApi } from "@/api/endpoints";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { Select, Textarea } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import { formatVND, formatDate } from "@/lib/format";
import type { Timesheet, TimesheetStatus } from "@/types/api";

const statusMeta: Record<TimesheetStatus, { label: string; tone: "warning" | "secondary" | "success" | "danger" }> = {
  pending: { label: "Chờ leader", tone: "warning" },
  leader_approved: { label: "Leader đã duyệt", tone: "secondary" },
  approved: { label: "Admin đã verify", tone: "success" },
  rejected: { label: "Từ chối", tone: "danger" },
};

export default function AdminAttendancePage() {
  const qc = useQueryClient();
  // "todo" = cần admin xử lý (pending + leader_approved) — mặc định, tránh giấu ca pending.
  const [status, setStatus] = useState<"todo" | "all" | TimesheetStatus>("todo");
  const [rejecting, setRejecting] = useState<Timesheet | null>(null);
  const [reason, setReason] = useState("");
  const [selected, setSelected] = useState<Set<number>>(new Set());

  // "todo" và "all" đều fetch tất cả rồi lọc client-side; trạng thái cụ thể lọc ở server.
  const serverFilter = status === "todo" || status === "all" ? undefined : { status };
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "timesheets", status],
    queryFn: () => payrollApi.listTimesheets(serverFilter),
    refetchInterval: 5000,
  });

  const rows = useMemo(() => {
    const list = data ?? [];
    if (status === "todo") {
      return list.filter((t) => t.status === "pending" || t.status === "leader_approved");
    }
    return list;
  }, [data, status]);

  const approve = useMutation({
    mutationFn: (id: number) => payrollApi.approveTimesheet(id),
    onSuccess: () => {
      toast.success("Đã verify ca công");
      void qc.invalidateQueries({ queryKey: ["admin", "timesheets"] });
      void qc.invalidateQueries({ queryKey: ["payroll"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const reject = useMutation({
    mutationFn: (args: { id: number; reason: string }) => payrollApi.rejectTimesheet(args.id, args.reason),
    onSuccess: () => {
      toast.success("Đã từ chối ca công");
      setRejecting(null);
      setReason("");
      void qc.invalidateQueries({ queryKey: ["admin", "timesheets"] });
      void qc.invalidateQueries({ queryKey: ["payroll"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const bulkApprove = useMutation({
    mutationFn: (ids: number[]) => payrollApi.bulkApproveTimesheets(ids),
    onSuccess: (res) => {
      toast.success(`Đã verify ${res.approved} ca`);
      if (res.failed.length) toast.error(`${res.failed.length} ca không verify được`);
      setSelected(new Set());
      void qc.invalidateQueries({ queryKey: ["admin", "timesheets"] });
      void qc.invalidateQueries({ queryKey: ["payroll"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Ca có thể verify (pending | leader_approved) → chọn được.
  const actionableIds = useMemo(
    () => rows.filter((r) => r.status === "pending" || r.status === "leader_approved").map((r) => r.id),
    [rows]
  );
  const allSelected = actionableIds.length > 0 && actionableIds.every((id) => selected.has(id));
  const selectedActionable = actionableIds.filter((id) => selected.has(id));
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(actionableIds));
  const toggleOne = (id: number) =>
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  useEffect(() => setSelected(new Set()), [status]); // đổi bộ lọc → bỏ chọn

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink-900 dark:text-cream-100">Duyệt công</h1>
          <p className="mt-1 text-sm text-ink-600 dark:text-cream-200/70">
            Admin kiểm lại ca do leader chấm/duyệt và ca của leader trước khi tính lương.
          </p>
        </div>
        <Select
          label="Trạng thái"
          value={status}
          onChange={(e) => setStatus(e.target.value as "all" | TimesheetStatus)}
          options={[
            { value: "todo", label: "Cần xử lý" },
            { value: "leader_approved", label: "Leader đã duyệt" },
            { value: "pending", label: "Chờ duyệt" },
            { value: "approved", label: "Admin đã verify" },
            { value: "rejected", label: "Từ chối" },
            { value: "all", label: "Tất cả" },
          ]}
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Spinner className="h-8 w-8" /></div>
      ) : rows.length === 0 ? (
        <EmptyState icon={<ShieldCheck className="h-8 w-8" />} title="Không có ca cần kiểm" description="Không có ca chờ xử lý. Đổi bộ lọc (vd 'Tất cả') để xem trạng thái khác." />
      ) : (
        <div className="space-y-3">
          {actionableIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-cream-200 bg-white px-4 py-2.5 shadow-soft dark:border-plum-700 dark:bg-plum-800">
              <label className="inline-flex items-center gap-2 text-sm text-ink-700 dark:text-cream-200">
                <input type="checkbox" checked={allSelected} onChange={toggleAll} className="h-4 w-4 accent-blush-500" />
                Chọn tất cả ({actionableIds.length})
                {selectedActionable.length > 0 && (
                  <span className="text-ink-500 dark:text-cream-200/60">· đã chọn {selectedActionable.length}</span>
                )}
              </label>
              <div className="flex gap-2">
                {selectedActionable.length > 0 && (
                  <Button size="sm" variant="outline" loading={bulkApprove.isPending} onClick={() => bulkApprove.mutate(selectedActionable)}>
                    Verify đã chọn ({selectedActionable.length})
                  </Button>
                )}
                <Button size="sm" loading={bulkApprove.isPending} onClick={() => bulkApprove.mutate(actionableIds)}>
                  Verify tất cả ({actionableIds.length})
                </Button>
              </div>
            </div>
          )}
          <div className="overflow-hidden rounded-lg border border-cream-200 bg-white shadow-soft dark:border-plum-700 dark:bg-plum-800">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1140px] text-sm">
              <thead className="bg-cream-50 text-left text-xs uppercase text-ink-500 dark:bg-plum-900/40 dark:text-cream-200/60">
                <tr>
                  <th className="px-4 py-3 w-10">
                    <input type="checkbox" checked={allSelected} onChange={toggleAll} className="h-4 w-4 accent-blush-500" aria-label="Chọn tất cả" />
                  </th>
                  <th className="px-4 py-3">Nhân sự</th>
                  <th className="px-4 py-3">Team</th>
                  <th className="px-4 py-3">Ngày / giờ</th>
                  <th className="px-4 py-3 text-right">HC</th>
                  <th className="px-4 py-3 text-right">OT</th>
                  <th className="px-4 py-3 text-right">Lương</th>
                  <th className="px-4 py-3">Leader xử lý</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200 dark:divide-plum-700">
                {rows.map((ts) => {
                  const meta = statusMeta[ts.status];
                  const canVerify = ts.status === "pending" || ts.status === "leader_approved";
                  return (
                    <tr key={ts.id} className="hover:bg-cream-50 dark:hover:bg-plum-700/30">
                      <td className="px-4 py-3">
                        {canVerify && (
                          <input type="checkbox" checked={selected.has(ts.id)} onChange={() => toggleOne(ts.id)} className="h-4 w-4 accent-blush-500" aria-label="Chọn ca" />
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-ink-900 dark:text-cream-100">{ts.user?.name ?? `User #${ts.user_id}`}</p>
                        <p className="text-xs text-ink-500 dark:text-cream-200/60">{ts.user?.email}</p>
                      </td>
                      <td className="px-4 py-3">{ts.team?.name ?? "Chưa chọn team"}</td>
                      <td className="px-4 py-3">
                        <p>{formatDate(ts.work_date)}</p>
                        <p className="font-mono text-xs text-ink-500 dark:text-cream-200/60">
                          {new Date(ts.clock_in).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}-
                          {new Date(ts.clock_out).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right">{ts.hours_regular.toFixed(1)}h</td>
                      <td className="px-4 py-3 text-right">{ts.hours_ot.toFixed(1)}h</td>
                      <td className="px-4 py-3 text-right font-semibold text-gold-600 dark:text-gold-300">{formatVND(ts.total_salary)}</td>
                      <td className="px-4 py-3">
                        {ts.approved_by ? (
                          <>
                            <p className="font-medium text-ink-800 dark:text-cream-100">{ts.approved_by.name}</p>
                            <p className="text-xs text-ink-500 dark:text-cream-200/60">{ts.approved_by.email}</p>
                          </>
                        ) : <span className="text-ink-400">Chưa có</span>}
                      </td>
                      <td className="px-4 py-3"><Badge tone={meta.tone}>{meta.label}</Badge></td>
                      <td className="px-4 py-3 text-right">
                        {canVerify ? (
                          <div className="inline-flex gap-1">
                            <button className="rounded-md bg-sage-100 p-2 text-sage-700 hover:bg-sage-200 dark:bg-sage-900/30 dark:text-sage-300" onClick={() => approve.mutate(ts.id)} title="Verify">
                              <Check className="h-4 w-4" />
                            </button>
                            <button className="rounded-md bg-red-100 p-2 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-300" onClick={() => setRejecting(ts)} title="Từ chối">
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ) : <span className="text-ink-400">-</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </div>
        </div>
      )}

      <Modal
        open={!!rejecting}
        onClose={() => { setRejecting(null); setReason(""); }}
        title="Từ chối ca công"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => { setRejecting(null); setReason(""); }}>Hủy</Button>
            <Button variant="danger" disabled={!reason.trim()} loading={reject.isPending} onClick={() => rejecting && reject.mutate({ id: rejecting.id, reason })}>
              Từ chối
            </Button>
          </div>
        }
      >
        <Textarea label="Lý do" required value={reason} onChange={(e) => setReason(e.target.value)} />
      </Modal>
    </div>
  );
}
