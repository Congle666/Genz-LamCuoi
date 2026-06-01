import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Plus, Edit, Trash2, Check, X, Clock, AlertCircle, User, Users } from "lucide-react";
import { payrollApi } from "@/api/endpoints";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { EmptyState } from "@/components/ui/EmptyState";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/context/AuthContext";
import { formatVND, formatDate } from "@/lib/format";
import type { Team, Timesheet, TimesheetStatus } from "@/types/api";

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
        <div className="rounded-2xl bg-white dark:bg-plum-800 border border-cream-200 dark:border-plum-700 shadow-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-ink-500 dark:text-cream-200/60 bg-cream-50 dark:bg-plum-900/40">
                <tr>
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
      )}

      <TimesheetFormModal
        key={`${editing?.id ?? "new"}-${forUserId ?? "own"}-${showForm ? "open" : "closed"}`}
        open={showForm}
        editing={editing}
        forUserId={forUserId}
        teamMembers={teamMembers}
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

function TimesheetFormModal({
  open,
  editing,
  forUserId,
  teamMembers,
  teams,
  onClose,
}: {
  open: boolean;
  editing: Timesheet | null;
  forUserId: number | undefined;
  teamMembers: Array<{ id: number; name: string; team?: string }>;
  teams: Team[];
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const [workDate, setWorkDate] = useState(editing?.work_date.slice(0, 10) ?? today);
  const [clockIn, setClockIn] = useState(editing ? new Date(editing.clock_in).toTimeString().slice(0, 5) : "09:00");
  const [clockOut, setClockOut] = useState(editing ? new Date(editing.clock_out).toTimeString().slice(0, 5) : "18:00");
  const [teamId, setTeamId] = useState(editing?.team_id ? String(editing.team_id) : "");
  const [hoursOT, setHoursOT] = useState(editing?.hours_ot ?? 0);
  const [note, setNote] = useState(editing?.note ?? "");
  const [targetUser, setTargetUser] = useState<number | undefined>(forUserId);

  const isForMember = !editing && forUserId !== undefined;

  const mutation = useMutation({
    mutationFn: () => {
      const body = { work_date: workDate, clock_in: clockIn, clock_out: clockOut, team_id: teamId ? Number(teamId) : null, hours_ot: hoursOT, note };
      if (editing) return payrollApi.updateTimesheet(editing.id, body);
      return payrollApi.createTimesheet(body, isForMember ? targetUser : undefined);
    },
    onSuccess: () => {
      toast.success(editing ? "Đã cập nhật" : isForMember ? "Đã chấm công cho member" : "Đã tạo timesheet");
      void qc.invalidateQueries({ queryKey: ["timesheets"] });
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? "Sửa timesheet" : isForMember ? "Chấm công cho member" : "Chấm công mới"}
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Hủy</Button>
          <Button onClick={() => mutation.mutate()} loading={mutation.isPending} disabled={isForMember && (!targetUser || !teamId)}>
            {editing ? "Lưu" : "Tạo"}
          </Button>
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
        <Select
          label="Team cua ca"
          required={isForMember}
          value={teamId}
          onChange={(e) => setTeamId(e.target.value)}
          options={[
            { value: "", label: "-- Chon team khi lam viec --" },
            ...teams.map((t) => ({ value: String(t.id), label: t.name })),
          ]}
          hint="Moi ca co the thuoc mot team khac nhau."
        />
        <Input label="Ngày làm việc" type="date" required value={workDate} onChange={(e) => setWorkDate(e.target.value)} />
        <div className="grid md:grid-cols-3 gap-4">
          <Input label="Gio vao" type="time" required value={clockIn} onChange={(e) => setClockIn(e.target.value)} />
          <Input
            label="Gio ra"
            type="time"
            required
            value={clockOut}
            onChange={(e) => setClockOut(e.target.value)}
            hint="Chon 00:00 neu ca ket thuc luc nua dem."
          />
          <Input
            label="Gio OT"
            type="number"
            min={0}
            step={0.5}
            value={hoursOT}
            onChange={(e) => setHoursOT(Number(e.target.value))}
            hint="Nhap tay so gio tang ca."
          />
        </div>
        <Textarea label="Ghi chú" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Mô tả công việc, thu chi phát sinh..." />
        <p className="text-xs text-ink-500 dark:text-cream-200/60 bg-cream-100 dark:bg-plum-900/50 p-3 rounded-lg">
          Mỗi dòng là một ca làm. Nếu làm 09:00-18:00 rồi 21:00-00:00, tạo 2 dòng cùng ngày; khoảng nghỉ giữa hai ca không tính lương.
        </p>
      </div>
    </Modal>
  );
}
