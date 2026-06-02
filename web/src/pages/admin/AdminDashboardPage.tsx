import { useQuery } from "@tanstack/react-query";
import {
  Users, Package, FolderKanban, Star, TrendingUp, Wallet, ArrowUp, ArrowDown,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart, Line,
  BarChart, Bar,
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from "recharts";
import { adminApi } from "@/api/endpoints";
import { formatVND } from "@/lib/format";
import { Spinner } from "@/components/ui/Spinner";
import { useTheme } from "@/context/ThemeContext";

// Brand palette cho charts
const COLORS = {
  blush: "#C9818E",
  blushLight: "#E5BEC5",
  gold: "#B89472",
  goldLight: "#DBB677",
  sage: "#8BA079",
  sageLight: "#A8B886",
  plum: "#2A2025",
};
const PIE_COLORS = [COLORS.blush, COLORS.gold, COLORS.sage, COLORS.blushLight, COLORS.goldLight];

const statusLabels: Record<string, string> = {
  planning: "Lên kế hoạch",
  confirmed: "Đã xác nhận",
  completed: "Hoàn thành",
  cancelled: "Đã huỷ",
};

export default function AdminDashboardPage() {
  const { theme } = useTheme();
  const tooltipStyle = theme === "dark"
    ? { background: "rgba(42, 32, 37, 0.95)", border: "1px solid #382B31", borderRadius: 12, fontSize: 12, color: "#F0EBE5" }
    : { background: "rgba(255, 250, 247, 0.97)", border: "1px solid #E5BEC5", borderRadius: 12, fontSize: 12 };
  const labelStyle = { color: theme === "dark" ? "#F0EBE5" : "#15110E", fontWeight: 600 };
  const axisColor = theme === "dark" ? "#A39B95" : "#695B50";

  const { data: overview, isLoading } = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: adminApi.overview,
    staleTime: 60_000,
  });
  const { data: revenue } = useQuery({
    queryKey: ["admin", "revenue"],
    queryFn: adminApi.revenueSeries,
    staleTime: 60_000,
  });
  const { data: categories } = useQuery({
    queryKey: ["admin", "category-breakdown"],
    queryFn: adminApi.categoryBreakdown,
    staleTime: 60_000,
  });
  const { data: statuses } = useQuery({
    queryKey: ["admin", "project-status"],
    queryFn: adminApi.projectStatusBreakdown,
    staleTime: 60_000,
  });
  const { data: topSvc } = useQuery({
    queryKey: ["admin", "top-services"],
    queryFn: adminApi.topServices,
    staleTime: 60_000,
  });

  if (isLoading) {
    return <div className="flex justify-center py-20"><Spinner className="h-8 w-8" /></div>;
  }

  const statusData = (statuses ?? []).map((s) => ({ name: statusLabels[s.status] ?? s.status, value: s.count }));
  const categoryData = (categories ?? []).map((c) => ({ name: c.category, count: c.count, avg: Math.round(c.avg_price) }));
  const revenueData = (revenue ?? []).map((r) => ({
    month: r.month.slice(5) + "/" + r.month.slice(2, 4), // "MM/YY"
    Doanh_thu: r.revenue,
    Booking: r.bookings,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display text-3xl font-bold text-ink-900 dark:text-cream-100">
          Dashboard <span className="italic text-blush-gradient">tổng quan</span>
        </h1>
        <p className="text-sm text-ink-600 dark:text-cream-200/70 mt-1">
          Theo dõi hoạt động và doanh thu của nền tảng theo thời gian thực.
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Wallet className="h-5 w-5" />}
          label="Doanh thu dự kiến"
          value={formatVND(overview?.expected_revenue ?? 0)}
          hint="từ booking đã xác nhận"
          accent="blush"
        />
        <StatCard
          icon={<TrendingUp className="h-5 w-5" />}
          label="Doanh thu tiềm năng"
          value={formatVND(overview?.potential_revenue ?? 0)}
          hint="tổng booking pipeline"
          accent="gold"
        />
        <StatCard
          icon={<Users className="h-5 w-5" />}
          label="Người dùng"
          value={(overview?.total_users ?? 0).toLocaleString("vi-VN")}
          hint={`+${overview?.new_users_this_month ?? 0} tháng này`}
          trend="up"
          accent="sage"
        />
        <StatCard
          icon={<FolderKanban className="h-5 w-5" />}
          label="Dự án cưới"
          value={(overview?.total_projects ?? 0).toLocaleString("vi-VN")}
          hint={`+${overview?.new_projects_this_month ?? 0} tháng này`}
          trend="up"
          accent="blush"
        />
      </div>

      {/* Secondary stats — services + reviews + favorites */}
      <div className="grid grid-cols-3 gap-4">
        <MiniStat icon={<Package className="h-4 w-4" />} label="Dịch vụ" value={overview?.total_services ?? 0} accent="blush" />
        <MiniStat icon={<Star className="h-4 w-4" />} label="Đánh giá" value={overview?.total_reviews ?? 0} accent="gold" />
        <MiniStat icon={<Star className="h-4 w-4" />} label="Yêu thích" value={overview?.total_favorites ?? 0} accent="sage" />
      </div>

      {/* Revenue chart */}
      <ChartCard
        title="Doanh thu theo tháng"
        subtitle="Pipeline 12 tháng gần nhất — từ booking đã xác nhận và hoàn thành"
      >
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke={theme === "dark" ? "rgba(245, 235, 220, 0.08)" : "rgba(120, 100, 90, 0.15)"} />
              <XAxis dataKey="month" tick={{ fill: axisColor, fontSize: 11 }} />
              <YAxis
                yAxisId="left"
                tick={{ fill: axisColor, fontSize: 11 }}
                tickFormatter={(v) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(0)}M` : v.toString())}
              />
              <YAxis yAxisId="right" orientation="right" tick={{ fill: axisColor, fontSize: 11 }} />
              <Tooltip
                contentStyle={tooltipStyle}
                labelStyle={labelStyle}
                formatter={(value, name) => {
                  const v = Number(value);
                  return name === "Doanh_thu" ? [formatVND(v), "Doanh thu"] : [v, "Booking"];
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line yAxisId="left" type="monotone" dataKey="Doanh_thu" stroke={COLORS.blush} strokeWidth={3} dot={{ fill: COLORS.blush, r: 4 }} activeDot={{ r: 6 }} name="Doanh thu (VND)" />
              <Line yAxisId="right" type="monotone" dataKey="Booking" stroke={COLORS.gold} strokeWidth={2} strokeDasharray="5 5" dot={{ fill: COLORS.gold, r: 3 }} name="Số booking" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* Lower row — category bar + status pie */}
      <div className="grid lg:grid-cols-[2fr_1fr] gap-6">
        <ChartCard title="Dịch vụ theo danh mục" subtitle="Số lượng và giá trung bình mỗi nhóm">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme === "dark" ? "rgba(245, 235, 220, 0.08)" : "rgba(120, 100, 90, 0.15)"} />
                <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} />
                <Tooltip
                  contentStyle={tooltipStyle} labelStyle={labelStyle}
                  formatter={(value, name) => {
                    const v = Number(value);
                    return name === "avg" ? [formatVND(v), "Giá TB"] : [v, "Số dịch vụ"];
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="count" fill={COLORS.blush} radius={[8, 8, 0, 0]} name="Số dịch vụ" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Trạng thái dự án" subtitle="Phân bố theo tình trạng">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                  labelLine={false}
                  style={{ fontSize: 11 }}
                >
                  {statusData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip
                  contentStyle={tooltipStyle} labelStyle={labelStyle}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Top services table */}
      <ChartCard title="Top dịch vụ được booking" subtitle="Xếp hạng theo số lần được thêm vào dự án">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-ink-500 dark:text-cream-200/60 border-b border-cream-200 dark:border-plum-700">
              <tr>
                <th className="py-3 px-2">#</th>
                <th className="py-3 px-2">Tên dịch vụ</th>
                <th className="py-3 px-2">Danh mục</th>
                <th className="py-3 px-2 text-right">Giá</th>
                <th className="py-3 px-2 text-right">Booking</th>
                <th className="py-3 px-2 text-right">Tổng doanh thu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200 dark:divide-plum-700">
              {(topSvc ?? []).slice(0, 10).map((s, i) => (
                <tr key={s.service_id} className="hover:bg-cream-50 dark:hover:bg-plum-700/30 transition-colors">
                  <td className="py-3 px-2 font-bold text-blush-500">#{i + 1}</td>
                  <td className="py-3 px-2 font-medium text-ink-900 dark:text-cream-100">{s.name}</td>
                  <td className="py-3 px-2 text-ink-600 dark:text-cream-200/70">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-cream-200 dark:bg-plum-700 text-xs">
                      {s.category}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-right">{formatVND(s.price)}</td>
                  <td className="py-3 px-2 text-right font-semibold">{s.times_booked}</td>
                  <td className="py-3 px-2 text-right font-bold text-gold-600 dark:text-gold-300">{formatVND(s.total_revenue)}</td>
                </tr>
              ))}
              {(topSvc ?? []).length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-ink-500 dark:text-cream-200/60">
                    Chưa có dữ liệu booking
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}

// ===== Subcomponents =====

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  hint?: string;
  trend?: "up" | "down";
  accent: "blush" | "gold" | "sage";
}

function StatCard({ icon, label, value, hint, trend, accent }: StatCardProps) {
  const accentClasses = {
    blush: "bg-blush-100 dark:bg-blush-900/30 text-blush-600 dark:text-blush-300",
    gold: "bg-gold-100 dark:bg-gold-900/30 text-gold-600 dark:text-gold-300",
    sage: "bg-sage-100 dark:bg-sage-900/30 text-sage-600 dark:text-sage-300",
  };
  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-plum-800 border border-cream-200 dark:border-plum-700 shadow-soft">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${accentClasses[accent]}`}>
          {icon}
        </div>
        {trend && (
          <span className={`inline-flex items-center gap-0.5 text-xs font-semibold ${trend === "up" ? "text-emerald-600" : "text-red-600"}`}>
            {trend === "up" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
            mới
          </span>
        )}
      </div>
      <p className="text-xs uppercase tracking-wider text-ink-500 dark:text-cream-200/60 font-semibold">{label}</p>
      <p className="mt-1 text-2xl font-display font-bold text-ink-900 dark:text-cream-100">{value}</p>
      {hint && <p className="text-xs text-ink-500 dark:text-cream-200/60 mt-1">{hint}</p>}
    </div>
  );
}

function MiniStat({ icon, label, value, accent = "blush" }: { icon: React.ReactNode; label: string; value: number; accent?: "blush" | "gold" | "sage" }) {
  const chip = {
    blush: "bg-blush-100 dark:bg-blush-900/30 text-blush-600 dark:text-blush-300",
    gold: "bg-gold-100 dark:bg-gold-900/30 text-gold-600 dark:text-gold-300",
    sage: "bg-sage-100 dark:bg-sage-900/30 text-sage-600 dark:text-sage-300",
  }[accent];
  return (
    <div className="flex items-center gap-3 p-4 rounded-2xl bg-white dark:bg-plum-800 border border-cream-200 dark:border-plum-700">
      <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${chip}`}>{icon}</span>
      <div>
        <p className="text-xs text-ink-500 dark:text-cream-200/60">{label}</p>
        <p className="font-display font-bold text-lg text-ink-900 dark:text-cream-100">{value.toLocaleString("vi-VN")}</p>
      </div>
    </div>
  );
}

function ChartCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-plum-800 border border-cream-200 dark:border-plum-700 shadow-soft text-ink-700 dark:text-cream-100">
      <div className="mb-4">
        <h3 className="font-display font-bold text-lg text-ink-900 dark:text-cream-100">{title}</h3>
        {subtitle && <p className="text-xs text-ink-500 dark:text-cream-200/60 mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}
