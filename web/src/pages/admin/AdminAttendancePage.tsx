import { useState } from "react";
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
  const [status, setStatus] = useState<"all" | TimesheetStatus>("leader_approved");
  const [rejecting, setRejecting] = useState<Timesheet | null>(null);
  const [reason, setReason] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "timesheets", status],
    queryFn: () => payrollApi.listTimesheets(status === "all" ? undefined : { status }),
    refetchInterval: 5000,
  });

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
            { value: "leader_approved", label: "Leader đã duyệt" },
            { value: "pending", label: "Chờ leader" },
            { value: "approved", label: "Admin đã verify" },
            { value: "rejected", label: "Từ chối" },
            { value: "all", label: "Tất cả" },
          ]}
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Spinner className="h-8 w-8" /></div>
      ) : !data || data.length === 0 ? (
        <EmptyState icon={<ShieldCheck className="h-8 w-8" />} title="Không có ca cần kiểm" description="Đổi bộ lọc để xem các trạng thái khác." />
      ) : (
        <div className="overflow-hidden rounded-lg border border-cream-200 bg-white shadow-soft dark:border-plum-700 dark:bg-plum-800">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-sm">
              <thead className="bg-cream-50 text-left text-xs uppercase text-ink-500 dark:bg-plum-900/40 dark:text-cream-200/60">
                <tr>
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
                {data.map((ts) => {
                  const meta = statusMeta[ts.status];
                  const canVerify = ts.status === "pending" || ts.status === "leader_approved";
                  return (
                    <tr key={ts.id} className="hover:bg-cream-50 dark:hover:bg-plum-700/30">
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
