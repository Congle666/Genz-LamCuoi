import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Plus, Edit, Trash2, Check, X, Clock, AlertCircle, User, Users, SlidersHorizontal } from "lucide-react";
import { payrollApi } from "@/api/endpoints";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { EmptyState } from "@/components/ui/EmptyState";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/context/AuthContext";
import { formatVND, formatDate } from "@/lib/format";
import { splitHours, calcSalary } from "@/lib/payrollCalc";
import type { StaffProfile, Team, Timesheet, TimesheetStatus } from "@/types/api";

type Tab = "own" | "team";

const statusBadge: Record<TimesheetStatus, { label: string; tone: "secondary" | "warning" | "success" | "danger" }> = {
  leader_approved: { label: "Cho admin verify", tone: "secondary" },
  pending: { label: "Chờ duyệt", tone: "warning" },
  approved: { label: "Đã duyệt", tone: "success" },
  rejected: { label: "Bị từ chối", tone: "danger" },
};

export default function StaffTimesheetPage() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const isLeader = user?.role === "leader" || user?.role === "admin";
  const isAdmin = user?.role === "admin";

  const [tab, setTab] = useState<Tab>("own");
  const [searchParams] = useSearchParams();
  // Leader bấm thông báo "có ca chờ duyệt" → mở thẳng tab Team duyệt.
  useEffect(() => {
    if (isLeader && searchParams.get("tab") === "team") setTab("team");
  }, [isLeader, searchParams]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Timesheet | null>(null);
  const [forUserId, setForUserId] = useState<number | undefined>(undefined);
  const [rejectingFor, setRejectingFor] = useState<Timesheet | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  // Realtime: refetch 3s
  const { data: timesheets, isLoading } = useQuery({
    queryKey: ["timesheets", "list"],
    queryFn: () => payrollApi.listTimesheets(),
    refetchInterval: 3000,
  });

  const { data: memberProfiles } = useQuery({
    queryKey: ["payroll", "team-members"],
    queryFn: payrollApi.listTeamMembers,
    enabled: isLeader,
  });

  const { data: workTeams } = useQuery({
    queryKey: ["payroll", "work-teams"],
    queryFn: payrollApi.listWorkTeams,
  });

  const ownTimesheets = useMemo(
    () => (timesheets ?? []).filter((ts) => ts.user_id === user?.id),
    [timesheets, user?.id]
  );
  const teamTimesheets = useMemo(
    () => (timesheets ?? []).filter((ts) => ts.user_id !== user?.id),
    [timesheets, user?.id]
  );

  // Unique team members from team timesheets — leader có thể chấm hộ
  const teamMembers = useMemo(() => {
    const seen = new Map<number, { id: number; name: string; team?: string }>();
    (memberProfiles ?? []).forEach((p) => {
      if (p.user_id !== user?.id) {
        seen.set(p.user_id, {
          id: p.user_id,
          name: p.user?.name ?? `User #${p.user_id}`,
          team: p.team?.name,
        });
      }
    });
    teamTimesheets.forEach((ts) => {
      if (!seen.has(ts.user_id)) {
        seen.set(ts.user_id, {
          id: ts.user_id,
          name: ts.user?.name ?? `User #${ts.user_id}`,
          team: ts.team?.name,
        });
      }
    });
    return Array.from(seen.values());
  }, [memberProfiles, teamTimesheets, user?.id]);

  const teamPendingCount = useMemo(
    () => teamTimesheets.filter((ts) => ts.status === "pending").length,
    [teamTimesheets]
  );
  const ownPendingCount = useMemo(
    () => ownTimesheets.filter((ts) => ts.status === "pending").length,
    [ownTimesheets]
  );

  const approveMutation = useMutation({
    mutationFn: (id: number) => payrollApi.approveTimesheet(id),
    onSuccess: () => {
      toast.success("Đã duyệt timesheet");
      void qc.invalidateQueries({ queryKey: ["timesheets"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rejectMutation = useMutation({
    mutationFn: (args: { id: number; reason: string }) => payrollApi.rejectTimesheet(args.id, args.reason),
    onSuccess: () => {
      toast.success("Đã từ chối");
      void qc.invalidateQueries({ queryKey: ["timesheets"] });
      setRejectingFor(null);
      setRejectReason("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => payrollApi.deleteTimesheet(id),
    onSuccess: () => {
      toast.success("Đã xoá");
      void qc.invalidateQueries({ queryKey: ["timesheets"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const [selectedTeam, setSelectedTeam] = useState<Set<number>>(new Set());
  const bulkApproveMutation = useMutation({
    mutationFn: (ids: number[]) => payrollApi.bulkApproveTimesheets(ids),
    onSuccess: (res) => {
      toast.success(`Đã duyệt ${res.approved} ca`);
      if (res.failed.length) toast.error(`${res.failed.length} ca không duyệt được`);
      setSelectedTeam(new Set());
      void qc.invalidateQueries({ queryKey: ["timesheets"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  // Leader chỉ duyệt được ca team đang pending (không phải của chính mình).
  const teamActionableIds = useMemo(
    () => teamTimesheets.filter((ts) => ts.status === "pending" && ts.user_id !== user?.id).map((ts) => ts.id),
    [teamTimesheets, user?.id]
  );
  const teamAllSelected = teamActionableIds.length > 0 && teamActionableIds.every((id) => selectedTeam.has(id));
  const teamSelected = teamActionableIds.filter((id) => selectedTeam.has(id));
  const toggleTeamAll = () => setSelectedTeam(teamAllSelected ? new Set() : new Set(teamActionableIds));
  const toggleTeamOne = (id: number) =>
    setSelectedTeam((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  useEffect(() => setSelectedTeam(new Set()), [tab]); // đổi tab → bỏ chọn

  const openCreateOwn = () => {
    setEditing(null);
    setForUserId(undefined);
    setShowForm(true);
  };

  const openCreateForMember = () => {
    setEditing(null);
    setForUserId(teamMembers[0]?.id);
    setShowForm(true);
  };

  const activeList = isLeader && tab === "team" ? teamTimesheets : ownTimesheets;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink-900 dark:text-cream-100">
            Bảng <span className="italic text-blush-gradient">chấm công</span>
          </h1>
          <p className="text-sm text-ink-600 dark:text-cream-200/70 mt-1">
            {isLeader
              ? "Phân tách 2 khu vực: chấm công cá nhân và duyệt timesheet của team (realtime mỗi 3 giây)."
              : "Tự fill timesheet hàng ngày, leader sẽ duyệt sau (cập nhật realtime)."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isLeader && tab === "team" && teamMembers.length > 0 && (
            <Button variant="outline" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateForMember}>
              Chấm công cho member
            </Button>
          )}
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateOwn}>
            Chấm công của tôi
          </Button>
        </div>
      </div>

      {isLeader && (
        <div className="inline-flex rounded-full bg-cream-100 dark:bg-plum-800 p-1 border border-cream-200 dark:border-plum-700">
          <button
            onClick={() => setTab("own")}
            className={`px-5 py-1.5 rounded-full text-sm font-semibold inline-flex items-center gap-2 transition-all ${
              tab === "own"
                ? "bg-gradient-blush text-white shadow-blush"
                : "text-ink-700 dark:text-cream-200"
            }`}
          >
            <User className="h-4 w-4" />
            Của tôi
            {ownPendingCount > 0 && (
              <Badge tone={tab === "own" ? "gray" : "warning"} className="!py-0">{ownPendingCount}</Badge>
            )}
          </button>
          <button
            onClick={() => setTab("team")}
            className={`px-5 py-1.5 rounded-full text-sm font-semibold inline-flex items-center gap-2 transition-all ${
              tab === "team"
                ? "bg-gradient-blush text-white shadow-blush"
                : "text-ink-700 dark:text-cream-200"
            }`}
          >
            <Users className="h-4 w-4" />
            Team duyệt
            {teamPendingCount > 0 && (
              <Badge tone={tab === "team" ? "gray" : "warning"} className="!py-0">{teamPendingCount}</Badge>
            )}
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="py-16 flex justify-center"><Spinner className="h-8 w-8" /></div>
      ) : activeList.length === 0 ? (
        <EmptyState
          icon={<Clock className="h-8 w-8" />}
          title={isLeader && tab === "team" ? "Team chưa có timesheet" : "Chưa có timesheet"}
          description={
            isLeader && tab === "team"
              ? "Khi member trong team chấm công, timesheet sẽ xuất hiện tại đây để bạn duyệt."
              : "Nhấn 'Chấm công của tôi' để bắt đầu."
          }
        />
      ) : (
        <div className="space-y-3">
          {isLeader && tab === "team" && teamActionableIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white dark:bg-plum-800 border border-cream-200 dark:border-plum-700 shadow-soft px-4 py-2.5">
              <label className="inline-flex items-center gap-2 text-sm text-ink-700 dark:text-cream-200">
                <input type="checkbox" checked={teamAllSelected} onChange={toggleTeamAll} className="h-4 w-4 accent-blush-500" />
                Chọn tất cả ({teamActionableIds.length})
                {teamSelected.length > 0 && (
                  <span className="text-ink-500 dark:text-cream-200/60">· đã chọn {teamSelected.length}</span>
                )}
              </label>
              <div className="flex gap-2">
                {teamSelected.length > 0 && (
                  <Button size="sm" variant="outline" loading={bulkApproveMutation.isPending} onClick={() => bulkApproveMutation.mutate(teamSelected)}>
                    Duyệt đã chọn ({teamSelected.length})
                  </Button>
                )}
                <Button size="sm" loading={bulkApproveMutation.isPending} onClick={() => bulkApproveMutation.mutate(teamActionableIds)}>
                  Duyệt tất cả ({teamActionableIds.length})
                </Button>
              </div>
            </div>
          )}
        <div className="rounded-2xl bg-white dark:bg-plum-800 border border-cream-200 dark:border-plum-700 shadow-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-ink-500 dark:text-cream-200/60 bg-cream-50 dark:bg-plum-900/40">
                <tr>
                  {isLeader && tab === "team" && (
                    <th className="px-4 py-3 w-10">
                      <input type="checkbox" checked={teamAllSelected} onChange={toggleTeamAll} className="h-4 w-4 accent-blush-500" aria-label="Chọn tất cả" />
                    </th>
                  )}
                  {isLeader && tab === "team" && <th className="px-4 py-3">Nhân viên</th>}
                  <th className="px-4 py-3">Ngày</th>
                  <th className="px-4 py-3">Giờ vào / ra</th>
                  <th className="px-4 py-3 text-right">HC</th>
                  <th className="px-4 py-3 text-right">OT</th>
                  <th className="px-4 py-3 text-right">Lương</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200 dark:divide-plum-700">
                {activeList.map((ts) => {
                  const isOwn = ts.user_id === user?.id;
                  const canEdit = (isOwn && ts.status === "pending") || (isLeader && !isOwn);
                  const canDelete = isOwn && ts.status === "pending";
                  const canApprove = isAdmin
                    ? ts.status === "pending" || ts.status === "leader_approved"
                    : isLeader && ts.status === "pending" && !isOwn;
                  const sb = statusBadge[ts.status];
                  return (
                    <tr key={ts.id} className="hover:bg-cream-50 dark:hover:bg-plum-700/30">
                      {isLeader && tab === "team" && (
                        <td className="px-4 py-3">
                          {ts.status === "pending" && !isOwn && (
                            <input type="checkbox" checked={selectedTeam.has(ts.id)} onChange={() => toggleTeamOne(ts.id)} className="h-4 w-4 accent-blush-500" aria-label="Chọn ca" />
                          )}
                        </td>
                      )}
                      {isLeader && tab === "team" && (
                        <td className="px-4 py-3">
                          <p className="font-medium text-ink-900 dark:text-cream-100">{ts.user?.name ?? `User #${ts.user_id}`}</p>
                          {ts.team && <p className="text-xs text-ink-500 dark:text-cream-200/60">{ts.team.name}</p>}
                        </td>
                      )}
                      <td className="px-4 py-3 text-ink-700 dark:text-cream-200">{formatDate(ts.work_date)}</td>
                      <td className="px-4 py-3 text-ink-700 dark:text-cream-200 font-mono text-xs">
                        {new Date(ts.clock_in).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                        <span className="text-ink-400 mx-1">→</span>
                        {new Date(ts.clock_out).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">{ts.hours_regular.toFixed(1)}h</td>
                      <td className="px-4 py-3 text-right">
                        {ts.hours_ot > 0 ? <span className="text-blush-600 dark:text-blush-300 font-semibold">{ts.hours_ot.toFixed(1)}h</span> : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-gold-600 dark:text-gold-300">{formatVND(ts.total_salary)}</td>
                      <td className="px-4 py-3">
                        <Badge tone={sb.tone}>{sb.label}</Badge>
                        {ts.status === "rejected" && ts.rejection_reason && (
                          <p className="text-xs text-red-600 mt-1 max-w-[180px] truncate" title={ts.rejection_reason}>
                            <AlertCircle className="inline h-3 w-3" /> {ts.rejection_reason}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1">
                          {canApprove && (
                            <>
                              <button
                                onClick={() => approveMutation.mutate(ts.id)}
                                className="p-1.5 rounded-md bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200 dark:hover:bg-emerald-900/50"
                                title="Duyệt"
                                aria-label="Duyệt"
                              >
                                <Check className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => setRejectingFor(ts)}
                                className="p-1.5 rounded-md bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-900/50"
                                title="Từ chối"
                                aria-label="Từ chối"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </>
                          )}
                          {canEdit && (
                            <button
                              onClick={() => { setEditing(ts); setForUserId(undefined); setShowForm(true); }}
                              className="p-1.5 rounded-md hover:bg-cream-100 dark:hover:bg-plum-700"
                              title="Sửa"
                              aria-label="Sửa"
                            >
                              <Edit className="h-4 w-4 text-ink-600 dark:text-cream-200" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              onClick={() => deleteMutation.mutate(ts.id)}
                              className="p-1.5 rounded-md text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                              title="Xoá"
                              aria-label="Xoá"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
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

      <TimesheetFormModal
        key={`${editing?.id ?? "new"}-${forUserId ?? "own"}-${showForm ? "open" : "closed"}`}
        open={showForm}
        editing={editing}
        forUserId={forUserId}
        teamMembers={teamMembers}
        memberProfiles={memberProfiles ?? []}
        teams={workTeams ?? []}
        onClose={() => { setShowForm(false); setEditing(null); setForUserId(undefined); }}
      />

      <Modal
        open={!!rejectingFor}
        onClose={() => { setRejectingFor(null); setRejectReason(""); }}
        title="Từ chối timesheet"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => { setRejectingFor(null); setRejectReason(""); }}>Hủy</Button>
            <Button
              variant="danger"
              loading={rejectMutation.isPending}
              disabled={!rejectReason.trim()}
              onClick={() => rejectingFor && rejectMutation.mutate({ id: rejectingFor.id, reason: rejectReason })}
            >
              Từ chối
            </Button>
          </div>
        }
      >
        <Textarea
          label="Lý do từ chối"
          required
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="VD: Sai giờ vào, thiếu giấy phép..."
        />
      </Modal>
    </div>
  );
}

interface SegmentInput {
  clockIn: string;
  clockOut: string;
  otOverride: string; // "" = tự động theo giờ; có số = override tay
}

function round1(v: number): string {
  return v.toFixed(1);
}

function TimesheetFormModal({
  open,
  editing,
  forUserId,
  teamMembers,
  memberProfiles,
  teams,
  onClose,
}: {
  open: boolean;
  editing: Timesheet | null;
  forUserId: number | undefined;
  teamMembers: Array<{ id: number; name: string; team?: string }>;
  memberProfiles: StaffProfile[];
  teams: Team[];
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const isForMember = !editing && forUserId !== undefined;

  const [workDate, setWorkDate] = useState(editing?.work_date.slice(0, 10) ?? today);
  const [teamId, setTeamId] = useState(editing?.team_id ? String(editing.team_id) : "");
  const [note, setNote] = useState(editing?.note ?? "");
  const [targetUser, setTargetUser] = useState<number | undefined>(forUserId);
  const [segments, setSegments] = useState<SegmentInput[]>(
    editing
      ? [{
          clockIn: new Date(editing.clock_in).toTimeString().slice(0, 5),
          clockOut: new Date(editing.clock_out).toTimeString().slice(0, 5),
          otOverride: "",
        }]
      : [{ clockIn: "09:00", clockOut: "18:00", otOverride: "" }]
  );

  // Hồ sơ lương để preview HC/OT/lương: self → /staff/profile, member → từ danh sách.
  const { data: myProfile } = useQuery({
    queryKey: ["staff", "my-profile"],
    queryFn: payrollApi.getMyStaffProfile,
    enabled: open && !isForMember,
  });
  const memberProfile = isForMember ? memberProfiles.find((p) => p.user_id === targetUser) : undefined;
  const ws = (isForMember ? memberProfile?.work_start_hour : myProfile?.work_start_hour) ?? 9;
  const we = (isForMember ? memberProfile?.work_end_hour : myProfile?.work_end_hour) ?? 18;
  const rate = (isForMember ? memberProfile?.hourly_rate : myProfile?.hourly_rate) ?? 0;
  const otMult = (isForMember ? memberProfile?.ot_multiplier : myProfile?.ot_multiplier) ?? 1.5;

  const previews = segments.map((s) => {
    const sp = splitHours(s.clockIn, s.clockOut, ws, we);
    const ot = s.otOverride !== "" ? Number(s.otOverride) || 0 : sp.ot;
    return { regular: sp.regular, ot, salary: calcSalary(sp.regular, ot, rate, otMult) };
  });
  const totalReg = previews.reduce((a, p) => a + p.regular, 0);
  const totalOT = previews.reduce((a, p) => a + p.ot, 0);
  const totalSalary = previews.reduce((a, p) => a + p.salary, 0);

  const updateSeg = (i: number, patch: Partial<SegmentInput>) =>
    setSegments((prev) => prev.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  const addSeg = () => setSegments((prev) => [...prev, { clockIn: "18:00", clockOut: "21:00", otOverride: "" }]);
  const removeSeg = (i: number) => setSegments((prev) => prev.filter((_, idx) => idx !== i));

  const mutation = useMutation({
    mutationFn: async () => {
      const bodyFor = (s: SegmentInput) => ({
        work_date: workDate,
        clock_in: s.clockIn,
        clock_out: s.clockOut,
        team_id: teamId ? Number(teamId) : null,
        note,
        ...(s.otOverride !== "" ? { hours_ot: Number(s.otOverride) || 0 } : {}),
      });
      if (editing) {
        await payrollApi.updateTimesheet(editing.id, bodyFor(segments[0]));
        return;
      }
      // Tạo tuần tự để tránh đụng kiểm tra trùng ca; báo rõ ca nào lỗi.
      for (const s of segments) {
        try {
          await payrollApi.createTimesheet(bodyFor(s), isForMember ? targetUser : undefined);
        } catch (e) {
          throw new Error(`Ca ${s.clockIn}-${s.clockOut}: ${(e as Error).message}`);
        }
      }
    },
    onSuccess: () => {
      toast.success(editing ? "Đã cập nhật" : isForMember ? `Đã chấm ${segments.length} ca cho member` : `Đã tạo ${segments.length} ca`);
      void qc.invalidateQueries({ queryKey: ["timesheets"] });
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? "Sửa ca làm" : isForMember ? "Chấm công cho member" : "Chấm công mới"}
      size="lg"
      footer={
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-ink-500 dark:text-cream-200/60">
            Tổng: <strong>{round1(totalReg)}h</strong> HC · <strong className="text-blush-600 dark:text-blush-300">{round1(totalOT)}h</strong> OT · <strong className="text-gold-600 dark:text-gold-300">{formatVND(totalSalary)}</strong>
          </span>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose}>Hủy</Button>
            <Button onClick={() => mutation.mutate()} loading={mutation.isPending} disabled={(isForMember && (!targetUser || !teamId)) || segments.length === 0}>
              {editing ? "Lưu" : `Tạo ${segments.length} ca`}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {isForMember && (
          <Select
            label="Member"
            required
            value={targetUser ? String(targetUser) : ""}
            onChange={(e) => setTargetUser(Number(e.target.value))}
            options={teamMembers.map((m) => ({
              value: String(m.id),
              label: `${m.name}${m.team ? ` — ${m.team}` : ""}`,
            }))}
          />
        )}
        <div className="grid md:grid-cols-2 gap-4">
          <Input label="Ngày làm việc" type="date" required value={workDate} onChange={(e) => setWorkDate(e.target.value)} />
          <Select
            label="Team của ca"
            required={isForMember}
            value={teamId}
            onChange={(e) => setTeamId(e.target.value)}
            options={[
              { value: "", label: "-- Chọn team khi làm việc --" },
              ...teams.map((t) => ({ value: String(t.id), label: t.name })),
            ]}
          />
        </div>

        <div className="rounded-lg border border-cream-200 dark:border-plum-700 overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-3 py-2 bg-cream-50 dark:bg-plum-900/40 border-b border-cream-200 dark:border-plum-700">
            <span className="text-sm font-semibold text-ink-800 dark:text-cream-100">Các ca trong ngày</span>
            <span className="text-xs text-ink-500 dark:text-cream-200/60">Khung HC {String(ws).padStart(2, "0")}:00–{String(we).padStart(2, "0")}:00 · nghỉ trưa 12–13h</span>
          </div>
          <div className="divide-y divide-cream-200 dark:divide-plum-700">
            {segments.map((s, i) => {
              const p = previews[i];
              const overnight = s.clockOut <= s.clockIn && s.clockOut !== "";
              return (
                <div key={i} className="p-3 space-y-2">
                  <div className="flex items-end gap-2">
                    <Input label="Giờ vào" type="time" value={s.clockIn} onChange={(e) => updateSeg(i, { clockIn: e.target.value })} className="min-w-0" />
                    <span className="pb-2.5 text-ink-400">→</span>
                    <Input label="Giờ ra" type="time" value={s.clockOut} onChange={(e) => updateSeg(i, { clockOut: e.target.value })} className="min-w-0" />
                    {segments.length > 1 && !editing && (
                      <button type="button" onClick={() => removeSeg(i)} className="mb-1 p-2 rounded-md text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" title="Xoá ca" aria-label="Xoá ca">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span className="text-ink-600 dark:text-cream-200/70">HC <strong>{round1(p.regular)}h</strong></span>
                    <span className="text-blush-600 dark:text-blush-300">OT <strong>{round1(p.ot)}h</strong>{s.otOverride !== "" && " (tay)"}</span>
                    <span className="text-gold-600 dark:text-gold-300 font-semibold">{formatVND(p.salary)}</span>
                    {overnight && <span className="text-ink-400">· qua nửa đêm</span>}
                    <button
                      type="button"
                      onClick={() => updateSeg(i, { otOverride: s.otOverride === "" ? String(splitHours(s.clockIn, s.clockOut, ws, we).ot) : "" })}
                      className="ml-auto inline-flex items-center gap-1 text-ink-500 dark:text-cream-200/60 hover:text-ink-800 dark:hover:text-cream-100"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      {s.otOverride === "" ? "Điều chỉnh OT" : "Dùng OT tự động"}
                    </button>
                  </div>
                  {s.otOverride !== "" && (
                    <Input
                      label="OT tay (giờ)"
                      type="number"
                      min={0}
                      step={0.5}
                      value={s.otOverride}
                      onChange={(e) => updateSeg(i, { otOverride: e.target.value })}
                      hint="Ghi đè OT tự động cho ca này."
                    />
                  )}
                </div>
              );
            })}
          </div>
          {!editing && (
            <button type="button" onClick={addSeg} className="w-full flex items-center justify-center gap-1.5 py-2.5 text-sm font-medium text-blush-600 dark:text-blush-300 hover:bg-cream-50 dark:hover:bg-plum-900/30 border-t border-cream-200 dark:border-plum-700">
              <Plus className="h-4 w-4" /> Thêm ca (vd 8–18 rồi 21–24)
            </button>
          )}
        </div>

        <Textarea label="Ghi chú" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Mô tả công việc, thu chi phát sinh..." />
        <p className="text-xs text-ink-500 dark:text-cream-200/60 bg-cream-100 dark:bg-plum-900/50 p-3 rounded-lg">
          OT tự tính theo giờ thực ngoài khung hành chính. Làm 06:00–24:00 hay tách ca 08–18 & 21–24 đều ghi nhận đúng giờ. Bấm "Điều chỉnh OT" nếu cần sửa tay.
        </p>
      </div>
    </Modal>
  );
}
