import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock, Users } from "lucide-react";
import { payrollApi } from "@/api/endpoints";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Spinner } from "@/components/ui/Spinner";
import { formatVND } from "@/lib/format";

export default function AdminStaffPage() {
  const { data: profiles, isLoading: loadingProfiles } = useQuery({
    queryKey: ["payroll", "staff-profiles"],
    queryFn: payrollApi.listStaffProfiles,
  });
  const { data: timesheets, isLoading: loadingTimesheets } = useQuery({
    queryKey: ["admin", "timesheets", "staff-map"],
    queryFn: () => payrollApi.listTimesheets(),
  });

  const rows = useMemo(() => {
    return (profiles ?? []).map((profile) => {
      const userSheets = (timesheets ?? []).filter((ts) => ts.user_id === profile.user_id);
      const teams = new Map<number, string>();
      userSheets.forEach((ts) => {
        if (ts.team_id && ts.team?.name) teams.set(ts.team_id, ts.team.name);
      });
      return {
        profile,
        teams: Array.from(teams.values()),
        totalSheets: userSheets.length,
        pending: userSheets.filter((ts) => ts.status === "pending" || ts.status === "leader_approved").length,
        approved: userSheets.filter((ts) => ts.status === "approved").length,
      };
    });
  }, [profiles, timesheets]);

  const isLoading = loadingProfiles || loadingTimesheets;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink-900 dark:text-cream-100">Nhân viên</h1>
        <p className="mt-1 text-sm text-ink-600 dark:text-cream-200/70">
          Hồ sơ lương, team đã làm theo từng ca, và tình trạng chấm công của nhân sự.
        </p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Spinner className="h-8 w-8" /></div>
      ) : rows.length === 0 ? (
        <EmptyState icon={<Users className="h-8 w-8" />} title="Chưa có nhân viên" description="Tạo hồ sơ nhân viên ở phần Thiết lập HR." />
      ) : (
        <div className="overflow-hidden rounded-lg border border-cream-200 bg-white shadow-soft dark:border-plum-700 dark:bg-plum-800">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-sm">
              <thead className="bg-cream-50 text-left text-xs uppercase text-ink-500 dark:bg-plum-900/40 dark:text-cream-200/60">
                <tr>
                  <th className="px-4 py-3">Nhân viên</th>
                  <th className="px-4 py-3">Team đã làm</th>
                  <th className="px-4 py-3 text-right">Lương/giờ</th>
                  <th className="px-4 py-3 text-right">OT</th>
                  <th className="px-4 py-3">Giờ chuẩn</th>
                  <th className="px-4 py-3 text-right">Ca công</th>
                  <th className="px-4 py-3 text-right">Chờ kiểm</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200 dark:divide-plum-700">
                {rows.map(({ profile, teams, totalSheets, pending, approved }) => (
                  <tr key={profile.user_id} className="hover:bg-cream-50 dark:hover:bg-plum-700/30">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink-900 dark:text-cream-100">{profile.user?.name ?? `User #${profile.user_id}`}</p>
                      <p className="text-xs text-ink-500 dark:text-cream-200/60">{profile.user?.email}</p>
                      <p className="mt-1 text-xs capitalize text-ink-500 dark:text-cream-200/60">{profile.user?.role}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex max-w-[320px] flex-wrap gap-1">
                        {teams.length > 0 ? teams.map((name) => <Badge key={name} tone="primary">{name}</Badge>) : <span className="text-ink-400">Chưa có ca theo team</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-gold-600 dark:text-gold-300">{formatVND(profile.hourly_rate)}</td>
                    <td className="px-4 py-3 text-right">x{profile.ot_multiplier.toFixed(1)}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-blush-500" />
                        {profile.work_start_hour}:00-{profile.work_end_hour}:00
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">{approved}/{totalSheets}</td>
                    <td className="px-4 py-3 text-right">{pending > 0 ? <Badge tone="warning">{pending}</Badge> : <span className="text-ink-400">0</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
