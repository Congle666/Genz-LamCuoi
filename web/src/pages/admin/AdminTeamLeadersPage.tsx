import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Crown, Users } from "lucide-react";
import { payrollApi } from "@/api/endpoints";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Spinner } from "@/components/ui/Spinner";

export default function AdminTeamLeadersPage() {
  const { data: teams, isLoading: loadingTeams } = useQuery({
    queryKey: ["payroll", "teams"],
    queryFn: payrollApi.listTeams,
  });
  const { data: timesheets, isLoading: loadingTimesheets } = useQuery({
    queryKey: ["admin", "timesheets", "team-map"],
    queryFn: () => payrollApi.listTimesheets(),
  });

  const rows = useMemo(() => {
    return (teams ?? []).map((team) => {
      const teamSheets = (timesheets ?? []).filter((ts) => ts.team_id === team.id);
      const members = new Map<number, string>();
      teamSheets.forEach((ts) => members.set(ts.user_id, ts.user?.name ?? `User #${ts.user_id}`));
      return {
        team,
        members: Array.from(members.entries()).map(([id, name]) => ({ id, name })),
        pending: teamSheets.filter((ts) => ts.status === "pending").length,
        leaderApproved: teamSheets.filter((ts) => ts.status === "leader_approved").length,
        approved: teamSheets.filter((ts) => ts.status === "approved").length,
      };
    });
  }, [teams, timesheets]);

  const isLoading = loadingTeams || loadingTimesheets;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink-900 dark:text-cream-100">Team Leader</h1>
        <p className="mt-1 text-sm text-ink-600 dark:text-cream-200/70">
          Xem từng team, leader phụ trách, nhân sự đã làm trong team và trạng thái ca công.
        </p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Spinner className="h-8 w-8" /></div>
      ) : rows.length === 0 ? (
        <EmptyState icon={<Crown className="h-8 w-8" />} title="Chưa có team" description="Tạo team ở phần Thiết lập HR." />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {rows.map(({ team, members, pending, leaderApproved, approved }) => (
            <section key={team.id} className="rounded-lg border border-cream-200 bg-white p-4 shadow-soft dark:border-plum-700 dark:bg-plum-800">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-ink-900 dark:text-cream-100">{team.name}</h2>
                  {team.description && <p className="mt-1 text-sm text-ink-600 dark:text-cream-200/70">{team.description}</p>}
                </div>
                <Badge tone={team.leader ? "secondary" : "warning"}>{team.leader ? "Có leader" : "Thiếu leader"}</Badge>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <div className="rounded-md bg-cream-50 p-3 dark:bg-plum-900/50">
                  <p className="text-xs uppercase text-ink-500 dark:text-cream-200/60">Leader</p>
                  <p className="mt-1 font-semibold text-ink-900 dark:text-cream-100">{team.leader?.name ?? "Chưa gán"}</p>
                  <p className="truncate text-xs text-ink-500 dark:text-cream-200/60">{team.leader?.email}</p>
                </div>
                <div className="rounded-md bg-cream-50 p-3 dark:bg-plum-900/50">
                  <p className="text-xs uppercase text-ink-500 dark:text-cream-200/60">Nhân sự đã làm</p>
                  <p className="mt-1 text-2xl font-bold text-ink-900 dark:text-cream-100">{members.length}</p>
                </div>
                <div className="rounded-md bg-cream-50 p-3 dark:bg-plum-900/50">
                  <p className="text-xs uppercase text-ink-500 dark:text-cream-200/60">Ca công</p>
                  <p className="mt-1 text-sm font-semibold text-ink-900 dark:text-cream-100">{approved} duyệt / {leaderApproved} chờ admin / {pending} chờ leader</p>
                </div>
              </div>

              <div className="mt-4">
                <p className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-ink-800 dark:text-cream-100">
                  <Users className="h-4 w-4" /> Thành viên từng làm team này
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {members.length > 0 ? members.map((m) => <Badge key={m.id} tone="gray">{m.name}</Badge>) : <span className="text-sm text-ink-500 dark:text-cream-200/60">Chưa có ca công</span>}
                </div>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
