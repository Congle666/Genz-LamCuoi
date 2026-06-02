import { useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Calendar,
  Clock,
  Plus,
  Receipt,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { payrollApi } from "@/api/endpoints";
import { Spinner } from "@/components/ui/Spinner";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { formatVND, formatDate } from "@/lib/format";
import { BankAccountCard } from "@/components/payroll/BankAccountCard";
import type { PayrollDayItem, TimesheetStatus } from "@/types/api";

type Period = "week" | "month";
type BadgeTone = "secondary" | "warning" | "success" | "danger" | "gray";

interface DayGroup {
  date: string;
  weekday: string;
  items: PayrollDayItem[];
  regularHours: number;
  otHours: number;
  approvedSalary: number;
  approvedCount: number;
  pendingCount: number;
  rejectedCount: number;
}

interface WeekGroup {
  key: string;
  label: string;
  days: DayGroup[];
  regularHours: number;
  otHours: number;
  approvedSalary: number;
  approvedCount: number;
  pendingCount: number;
}

const statusTone: Record<TimesheetStatus, "secondary" | "warning" | "success" | "danger"> = {
  pending: "warning",
  leader_approved: "secondary",
  approved: "success",
  rejected: "danger",
};

const statusLabel: Record<TimesheetStatus, string> = {
  leader_approved: "Cho admin verify",
  pending: "Chờ duyệt",
  approved: "Đã duyệt",
  rejected: "Từ chối",
};

function toDateKey(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateKey(date: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function periodRange(period: Period): { from: string; to: string; label: string } {
  const now = new Date();
  if (period === "week") {
    const day = now.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    const start = new Date(now);
    start.setDate(now.getDate() + diff);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return { from: toDateKey(start), to: toDateKey(end), label: `Tuần ${formatShortDate(toDateKey(start))} - ${formatShortDate(toDateKey(end))}` };
  }
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { from: toDateKey(first), to: toDateKey(last), label: `Tháng ${now.getMonth() + 1}/${now.getFullYear()}` };
}

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatShortDate(date: string): string {
  return new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit" }).format(parseDateKey(date));
}

function formatWeekday(date: string): string {
  const labels = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  return labels[parseDateKey(date).getDay()];
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "--:--";
  return d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", hour12: false });
}

function round1(value: number): string {
  return value.toFixed(1);
}

function buildWeekGroups(items: PayrollDayItem[]): WeekGroup[] {
  const dayMap = new Map<string, PayrollDayItem[]>();
  for (const item of items) {
    const list = dayMap.get(item.date) ?? [];
    list.push(item);
    dayMap.set(item.date, list);
  }

  const days = Array.from(dayMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, dayItems]) => {
      const sorted = [...dayItems].sort((a, b) => new Date(a.clock_in).getTime() - new Date(b.clock_in).getTime());
      const approved = sorted.filter((item) => item.status === "approved");
      return {
        date,
        weekday: formatWeekday(date),
        items: sorted,
        regularHours: sorted.reduce((sum, item) => sum + item.regular_hours, 0),
        otHours: sorted.reduce((sum, item) => sum + item.ot_hours, 0),
        approvedSalary: approved.reduce((sum, item) => sum + item.salary, 0),
        approvedCount: approved.length,
        pendingCount: sorted.filter((item) => item.status === "pending" || item.status === "leader_approved").length,
        rejectedCount: sorted.filter((item) => item.status === "rejected").length,
      };
    });

  const weekMap = new Map<string, DayGroup[]>();
  for (const day of days) {
    const weekStart = toDateKey(startOfWeek(parseDateKey(day.date)));
    const list = weekMap.get(weekStart) ?? [];
    list.push(day);
    weekMap.set(weekStart, list);
  }

  return Array.from(weekMap.entries()).map(([key, weekDays]) => {
    const start = parseDateKey(key);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return {
      key,
      label: `${formatShortDate(key)} - ${formatShortDate(toDateKey(end))}`,
      days: weekDays,
      regularHours: weekDays.reduce((sum, day) => sum + day.regularHours, 0),
      otHours: weekDays.reduce((sum, day) => sum + day.otHours, 0),
      approvedSalary: weekDays.reduce((sum, day) => sum + day.approvedSalary, 0),
      approvedCount: weekDays.reduce((sum, day) => sum + day.approvedCount, 0),
      pendingCount: weekDays.reduce((sum, day) => sum + day.pendingCount, 0),
    };
  });
}

function dayStatus(day: DayGroup): { label: string; tone: BadgeTone } {
  if (day.items.length === day.approvedCount) return { label: "Đã duyệt", tone: "success" };
  if (day.approvedCount > 0) return { label: `${day.approvedCount}/${day.items.length} duyệt`, tone: "warning" };
  if (day.pendingCount > 0) return { label: "Chờ duyệt", tone: "warning" };
  if (day.rejectedCount > 0) return { label: "Từ chối", tone: "danger" };
  return { label: "—", tone: "gray" };
}

const expenseSchema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z.number().positive("Số tiền phải > 0"),
  description: z.string().max(500).optional(),
  occurred_at: z.string().min(1, "Chọn ngày"),
});
type ExpenseForm = z.infer<typeof expenseSchema>;

export default function StaffPayrollPage() {
  const qc = useQueryClient();
  const [period, setPeriod] = useState<Period>("month");
  const range = useMemo(() => periodRange(period), [period]);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["payroll", "summary", period, range.from, range.to],
    queryFn: () => payrollApi.payrollSummary({ from: range.from, to: range.to }),
    refetchInterval: 3000,
  });

  const weekGroups = useMemo(() => buildWeekGroups(data?.breakdown ?? []), [data?.breakdown]);

  const form = useForm<ExpenseForm>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      type: "income",
      amount: 0,
      description: "",
      occurred_at: toDateKey(new Date()),
    },
  });

  const createExpense = useMutation({
    mutationFn: (d: ExpenseForm) =>
      payrollApi.createExpense({
        type: d.type,
        amount: d.amount,
        description: d.description ?? "",
        occurred_at: d.occurred_at,
      }),
    onSuccess: () => {
      toast.success("Đã thêm khoản phụ");
      void qc.invalidateQueries({ queryKey: ["payroll", "summary"] });
      setExpenseModalOpen(false);
      form.reset({
        type: "income",
        amount: 0,
        description: "",
        occurred_at: toDateKey(new Date()),
      });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteExpense = useMutation({
    mutationFn: (id: number) => payrollApi.deleteExpense(id),
    onSuccess: () => {
      toast.success("Đã xoá");
      void qc.invalidateQueries({ queryKey: ["payroll", "summary"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink-900 dark:text-cream-100">Bảng lương</h1>
          <p className="mt-1 text-sm text-ink-600 dark:text-cream-200/70">
            HC 09:00-18:00, nghỉ trưa 12:00-13:00 không tính lương.
          </p>
        </div>
        <div className="inline-flex rounded-lg bg-white dark:bg-plum-800 p-1 border border-cream-200 dark:border-plum-700">
          {(["week", "month"] as Period[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`h-9 px-4 rounded-md text-sm font-semibold transition-colors ${
                period === p
                  ? "bg-ink-900 text-white dark:bg-cream-100 dark:text-ink-900"
                  : "text-ink-700 hover:bg-cream-100 dark:text-cream-200 dark:hover:bg-plum-700"
              }`}
            >
              {p === "week" ? "Tuần" : "Tháng"}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 text-sm text-ink-500 dark:text-cream-200/60">
        <Calendar className="h-4 w-4" />
        <span>{range.label}</span>
      </div>

      {isLoading ? (
        <div className="py-16 flex justify-center"><Spinner className="h-8 w-8" /></div>
      ) : !data ? null : (
        <>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <MetricTile
              icon={<Wallet className="h-5 w-5" />}
              label="Thực nhận"
              value={formatVND(data.net_salary)}
              hint={`${formatVND(data.gross_salary)} lương duyệt`}
              tone="gold"
            />
            <MetricTile
              icon={<Clock className="h-5 w-5" />}
              label="Giờ hành chính"
              value={`${round1(data.total_regular_hours)}h`}
              hint={`${data.approved_count} timesheet đã duyệt`}
              tone="sage"
            />
            <MetricTile
              icon={<TrendingUp className="h-5 w-5" />}
              label="Giờ OT"
              value={`${round1(data.total_ot_hours)}h`}
              hint={`Hệ số x${data.ot_multiplier}`}
              tone="blush"
            />
            <MetricTile
              icon={<Receipt className="h-5 w-5" />}
              label="Khoản phụ"
              value={`+${formatVND(data.total_income)} / -${formatVND(data.total_expense)}`}
              hint={`${data.expenses?.length ?? 0} mục trong kỳ`}
              tone="ink"
            />
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
            <section className="rounded-lg bg-white dark:bg-plum-800 border border-cream-200 dark:border-plum-700 shadow-soft overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-cream-200 dark:border-plum-700">
                <div>
                  <h2 className="text-base font-bold text-ink-900 dark:text-cream-100">Chi tiết công theo {period === "week" ? "tuần" : "tháng"}</h2>
                  <p className="text-xs text-ink-500 dark:text-cream-200/60">
                    Một ngày có thể có nhiều ca rời nhau; lương chỉ cộng ca đã duyệt.
                  </p>
                </div>
                {data.pending_count > 0 && <Badge tone="warning">{data.pending_count} chờ duyệt</Badge>}
              </div>

              {weekGroups.length === 0 ? (
                <p className="py-12 text-center text-sm text-ink-500 dark:text-cream-200/60">Chưa có chấm công trong kỳ này.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[920px] text-sm">
                    <thead className="bg-cream-50 text-left text-xs uppercase text-ink-500 dark:bg-plum-900/40 dark:text-cream-200/60">
                      <tr>
                        <th className="px-4 py-3">Ngày</th>
                        <th className="px-4 py-3">Ca làm</th>
                        <th className="px-4 py-3 text-right">HC</th>
                        <th className="px-4 py-3 text-right">OT</th>
                        <th className="px-4 py-3 text-right">Lương duyệt</th>
                        <th className="px-4 py-3">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-cream-200 dark:divide-plum-700">
                      {weekGroups.map((week) => (
                        <PayrollWeekRows key={week.key} week={week} />
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <div className="space-y-4">
            <BankAccountCard netAmount={data.net_salary} addInfo={`Luong ${range.from} - ${range.to}`} />
            <section className="rounded-lg bg-white dark:bg-plum-800 border border-cream-200 dark:border-plum-700 shadow-soft overflow-hidden">
              <div className="flex items-start justify-between gap-3 px-4 py-3 border-b border-cream-200 dark:border-plum-700">
                <div>
                  <h2 className="text-base font-bold text-ink-900 dark:text-cream-100">Khoản phụ</h2>
                  <p className="text-xs text-ink-500 dark:text-cream-200/60">Thưởng, hoàn ứng, mượn hoặc ứng trước.</p>
                </div>
                <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setExpenseModalOpen(true)}>
                  Thêm
                </Button>
              </div>
              {!data.expenses || data.expenses.length === 0 ? (
                <p className="py-10 text-center text-sm text-ink-500 dark:text-cream-200/60">Chưa có khoản phụ trong kỳ này.</p>
              ) : (
                <ul className="divide-y divide-cream-200 dark:divide-plum-700">
                  {data.expenses.map((e) => (
                    <li key={e.id} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        {e.type === "income" ? (
                          <ArrowUpCircle className="mt-0.5 h-5 w-5 shrink-0 text-sage-600 dark:text-sage-300" />
                        ) : (
                          <ArrowDownCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-300" />
                        )}
                        <div className="min-w-0">
                          <p className={`font-semibold ${e.type === "income" ? "text-sage-600 dark:text-sage-300" : "text-red-600 dark:text-red-300"}`}>
                            {e.type === "income" ? "+" : "-"}{formatVND(e.amount)}
                          </p>
                          <p className="truncate text-sm text-ink-700 dark:text-cream-200/80">{e.description || "—"}</p>
                          <p className="text-xs text-ink-500 dark:text-cream-200/60">{formatDate(e.occurred_at)}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteExpense.mutate(e.id)}
                        className="shrink-0 rounded-md p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                        aria-label="Xoá"
                        title="Xoá"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            </div>
          </div>
        </>
      )}

      <Modal
        open={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        title="Thêm khoản phụ"
        size="md"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setExpenseModalOpen(false)}>Hủy</Button>
            <Button onClick={form.handleSubmit((d) => createExpense.mutate(d))} loading={createExpense.isPending}>
              Lưu
            </Button>
          </div>
        }
      >
        <form className="space-y-4">
          <Select
            label="Loại"
            options={[
              { value: "income", label: "Thưởng / Hoàn ứng (+)" },
              { value: "expense", label: "Mượn / Ứng trước (-)" },
            ]}
            {...form.register("type")}
          />
          <Input
            label="Số tiền (VND)"
            type="number"
            min={1}
            required
            error={form.formState.errors.amount?.message}
            {...form.register("amount", { valueAsNumber: true })}
          />
          <Input
            label="Ngày"
            type="date"
            required
            error={form.formState.errors.occurred_at?.message}
            {...form.register("occurred_at")}
          />
          <Textarea
            label="Mô tả"
            placeholder="VD: thưởng dự án, hoàn ứng, ứng trước..."
            rows={2}
            {...form.register("description")}
          />
        </form>
      </Modal>
    </div>
  );
}

function PayrollWeekRows({ week }: { week: WeekGroup }) {
  return (
    <>
      <tr className="bg-cream-100/70 dark:bg-plum-900/50">
        <td colSpan={6} className="px-4 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-ink-900 dark:text-cream-100">Tuần {week.label}</span>
            <span className="text-xs text-ink-500 dark:text-cream-200/60">
              HC {round1(week.regularHours)}h · OT {round1(week.otHours)}h · {formatVND(week.approvedSalary)}
              {week.pendingCount > 0 ? ` · ${week.pendingCount} chờ duyệt` : ""}
            </span>
          </div>
        </td>
      </tr>
      {week.days.map((day) => {
        const status = dayStatus(day);
        return (
          <tr key={day.date} className="hover:bg-cream-50 dark:hover:bg-plum-700/30">
            <td className="px-4 py-3 align-top">
              <p className="font-semibold text-ink-900 dark:text-cream-100">{day.weekday}</p>
              <p className="text-xs text-ink-500 dark:text-cream-200/60">{formatDate(day.date)}</p>
            </td>
            <td className="px-4 py-3 align-top">
              <ShiftTimeline items={day.items} />
            </td>
            <td className="px-4 py-3 align-top text-right font-semibold">{round1(day.regularHours)}h</td>
            <td className="px-4 py-3 align-top text-right">
              {day.otHours > 0 ? <span className="font-semibold text-blush-600 dark:text-blush-300">{round1(day.otHours)}h</span> : "—"}
            </td>
            <td className="px-4 py-3 align-top text-right font-bold text-gold-600 dark:text-gold-300">{formatVND(day.approvedSalary)}</td>
            <td className="px-4 py-3 align-top"><Badge tone={status.tone}>{status.label}</Badge></td>
          </tr>
        );
      })}
    </>
  );
}

function ShiftTimeline({ items }: { items: PayrollDayItem[] }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {items.map((item, index) => {
        const previous = items[index - 1];
        const gapMs = previous ? new Date(item.clock_in).getTime() - new Date(previous.clock_out).getTime() : 0;
        return (
          <div key={item.timesheet_id} className="contents">
            {previous && gapMs > 60_000 && (
              <span className="rounded-md border border-dashed border-ink-300 px-2 py-1 text-xs text-ink-500 dark:border-plum-600 dark:text-cream-200/60">
                Nghỉ {formatTime(previous.clock_out)}-{formatTime(item.clock_in)}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-md border border-cream-300 bg-cream-50 px-2 py-1 text-xs font-semibold text-ink-800 dark:border-plum-600 dark:bg-plum-900/60 dark:text-cream-100">
              {formatTime(item.clock_in)}-{formatTime(item.clock_out)}
              <Badge tone={statusTone[item.status]} className="!px-1.5 !py-0 text-[10px]">{statusLabel[item.status]}</Badge>
            </span>
          </div>
        );
      })}
    </div>
  );
}

function MetricTile({ icon, label, value, hint, tone }: {
  icon: ReactNode;
  label: string;
  value: string;
  hint: string;
  tone: "blush" | "gold" | "sage" | "ink";
}) {
  const tones = {
    blush: "bg-blush-100 text-blush-700 dark:bg-blush-900/30 dark:text-blush-300",
    gold: "bg-gold-100 text-gold-700 dark:bg-gold-900/30 dark:text-gold-300",
    sage: "bg-sage-100 text-sage-700 dark:bg-sage-900/30 dark:text-sage-300",
    ink: "bg-ink-100 text-ink-700 dark:bg-plum-700 dark:text-cream-200",
  };
  return (
    <div className="rounded-lg bg-white dark:bg-plum-800 border border-cream-200 dark:border-plum-700 p-4 shadow-soft">
      <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-lg ${tones[tone]}`}>{icon}</div>
      <p className="text-xs font-semibold uppercase text-ink-500 dark:text-cream-200/60">{label}</p>
      <p className="mt-1 text-xl font-bold text-ink-900 dark:text-cream-100">{value}</p>
      <p className="mt-1 text-xs text-ink-500 dark:text-cream-200/60">{hint}</p>
    </div>
  );
}
