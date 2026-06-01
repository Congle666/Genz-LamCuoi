import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Calendar, Wallet } from "lucide-react";
import { payrollApi } from "@/api/endpoints";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import { formatDate, formatVND } from "@/lib/format";

function toDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export default function AdminPayrollReviewPage() {
  const now = new Date();
  const [period, setPeriod] = useState(() => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);
  const { data: profiles, isLoading: loadingProfiles } = useQuery({
    queryKey: ["payroll", "staff-profiles"],
    queryFn: payrollApi.listStaffProfiles,
  });
  const [selectedUserId, setSelectedUserId] = useState<number | undefined>(undefined);

  const effectiveUserId = selectedUserId ?? profiles?.[0]?.user_id;
  const range = useMemo(() => {
    const [year, month] = period.split("-").map(Number);
    const from = new Date(year, month - 1, 1);
    const to = new Date(year, month, 0);
    return { from: toDateKey(from), to: toDateKey(to) };
  }, [period]);

  const { data: summary, isLoading: loadingSummary } = useQuery({
    queryKey: ["admin", "payroll-summary", effectiveUserId, range.from, range.to],
    queryFn: () => payrollApi.payrollSummary({ user_id: effectiveUserId, from: range.from, to: range.to }),
    enabled: !!effectiveUserId,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink-900 dark:text-cream-100">Kiểm lương</h1>
          <p className="mt-1 text-sm text-ink-600 dark:text-cream-200/70">
            Admin kiểm lương theo ca đã verify, OT nhập tay, khoản cộng/trừ và trạng thái chờ duyệt.
          </p>
        </div>
        <div className="grid gap-3 md:grid-cols-[260px_180px]">
          <Select
            label="Nhân sự"
            value={effectiveUserId ? String(effectiveUserId) : ""}
            onChange={(e) => setSelectedUserId(Number(e.target.value))}
            options={(profiles ?? []).map((p) => ({ value: String(p.user_id), label: `${p.user?.name ?? p.user_id} (${p.user?.role})` }))}
          />
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-ink-700 dark:text-cream-100">Tháng</span>
            <input
              type="month"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="input-base h-11 rounded-lg"
            />
          </label>
        </div>
      </div>

      {loadingProfiles || loadingSummary ? (
        <div className="flex justify-center py-16"><Spinner className="h-8 w-8" /></div>
      ) : !summary ? (
        <EmptyState icon={<Wallet className="h-8 w-8" />} title="Chưa có dữ liệu lương" description="Chọn nhân sự để kiểm lương." />
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <Metric label="Thực nhận" value={formatVND(summary.net_salary)} hint="Sau cộng/trừ" />
            <Metric label="Lương verify" value={formatVND(summary.gross_salary)} hint={`${summary.approved_count} ca đã verify`} />
            <Metric label="Giờ HC / OT" value={`${summary.total_regular_hours.toFixed(1)}h / ${summary.total_ot_hours.toFixed(1)}h`} hint={`Hệ số OT x${summary.ot_multiplier}`} />
            <Metric label="Chờ xử lý" value={`${summary.pending_count}`} hint="Không tính vào lương" />
          </div>

          <section className="overflow-hidden rounded-lg border border-cream-200 bg-white shadow-soft dark:border-plum-700 dark:bg-plum-800">
            <div className="flex items-center gap-2 border-b border-cream-200 px-4 py-3 dark:border-plum-700">
              <Calendar className="h-4 w-4 text-blush-500" />
              <h2 className="font-bold text-ink-900 dark:text-cream-100">Chi tiết ca công</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-sm">
                <thead className="bg-cream-50 text-left text-xs uppercase text-ink-500 dark:bg-plum-900/40 dark:text-cream-200/60">
                  <tr>
                    <th className="px-4 py-3">Ngày</th>
                    <th className="px-4 py-3">Giờ</th>
                    <th className="px-4 py-3 text-right">HC</th>
                    <th className="px-4 py-3 text-right">OT</th>
                    <th className="px-4 py-3 text-right">Lương</th>
                    <th className="px-4 py-3">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200 dark:divide-plum-700">
                  {summary.breakdown.map((item) => (
                    <tr key={item.timesheet_id}>
                      <td className="px-4 py-3">{formatDate(item.date)}</td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {new Date(item.clock_in).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}-
                        {new Date(item.clock_out).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                      </td>
                      <td className="px-4 py-3 text-right">{item.regular_hours.toFixed(1)}h</td>
                      <td className="px-4 py-3 text-right">{item.ot_hours.toFixed(1)}h</td>
                      <td className="px-4 py-3 text-right font-semibold text-gold-600 dark:text-gold-300">{formatVND(item.salary)}</td>
                      <td className="px-4 py-3"><Badge tone={item.status === "approved" ? "success" : item.status === "rejected" ? "danger" : "warning"}>{item.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function Metric({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-lg border border-cream-200 bg-white p-4 shadow-soft dark:border-plum-700 dark:bg-plum-800">
      <p className="text-xs font-semibold uppercase text-ink-500 dark:text-cream-200/60">{label}</p>
      <p className="mt-1 text-xl font-bold text-ink-900 dark:text-cream-100">{value}</p>
      <p className="mt-1 text-xs text-ink-500 dark:text-cream-200/60">{hint}</p>
    </div>
  );
}
