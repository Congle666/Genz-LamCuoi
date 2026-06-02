import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Users, Plus, Trash2, Edit, Crown, UserPlus, Clock, DollarSign, Copy, Link as LinkIcon } from "lucide-react";
import { payrollApi, adminApi } from "@/api/endpoints";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatVND } from "@/lib/format";
import type { Team, StaffProfile } from "@/types/api";

type Tab = "teams" | "staff";

export default function AdminTeamsPage() {
  const [tab, setTab] = useState<Tab>("teams");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink-900 dark:text-cream-100">
          Quản lý <span className="italic text-blush-gradient">đội ngũ</span>
        </h1>
        <p className="text-sm text-ink-600 dark:text-cream-200/70 mt-1">
          Tạo team, gán leader và setup mức lương cho từng nhân viên.
        </p>
      </div>

      <div className="border-b border-cream-200 dark:border-plum-700">
        <div className="flex gap-1">
          {(["teams", "staff"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
                tab === t
                  ? "border-blush-500 text-blush-600 dark:text-blush-300"
                  : "border-transparent text-ink-600 dark:text-cream-200/70 hover:text-ink-900 dark:hover:text-cream-100"
              }`}
            >
              {t === "teams" ? "🏢 Đội nhóm" : "💼 Hồ sơ nhân viên"}
            </button>
          ))}
        </div>
      </div>

      {tab === "teams" ? <TeamsTab /> : <StaffTab />}
    </div>
  );
}

// ====================== TEAMS TAB ======================

function TeamsTab() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Team | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [confirmDel, setConfirmDel] = useState<Team | null>(null);

  const { data: teams, isLoading } = useQuery({
    queryKey: ["payroll", "teams"],
    queryFn: payrollApi.listTeams,
  });

  const { data: users } = useQuery({
    queryKey: ["admin", "users", "all"],
    queryFn: () => adminApi.listUsers(1, 100),
  });

  const delMutation = useMutation({
    mutationFn: (id: number) => payrollApi.deleteTeam(id),
    onSuccess: () => {
      toast.success("Đã xoá team");
      void qc.invalidateQueries({ queryKey: ["payroll", "teams"] });
      setConfirmDel(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setShowCreate(true)}>
          Tạo team mới
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Spinner className="h-8 w-8" /></div>
      ) : !teams || teams.length === 0 ? (
        <EmptyState
          icon={<Users className="h-8 w-8" />}
          title="Chưa có team nào"
          description="Tạo team đầu tiên để bắt đầu phân chia nhân viên."
          action={<Button onClick={() => setShowCreate(true)}>Tạo team</Button>}
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {teams.map((t) => (
            <div key={t.id} className="p-5 rounded-2xl bg-white dark:bg-plum-800 border border-cream-200 dark:border-plum-700 shadow-soft">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-display font-bold text-lg text-ink-900 dark:text-cream-100">{t.name}</h3>
                  {t.description && <p className="text-sm text-ink-600 dark:text-cream-200/70 mt-0.5">{t.description}</p>}
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => setEditing(t)} className="p-2 rounded-md hover:bg-cream-100 dark:hover:bg-plum-700">
                    <Edit className="h-4 w-4 text-ink-600 dark:text-cream-200" />
                  </button>
                  <button onClick={() => setConfirmDel(t)} className="p-2 rounded-md text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm mb-2">
                <Crown className="h-4 w-4 text-gold-500" />
                <span className="text-ink-700 dark:text-cream-200">
                  Leader: <strong>{t.leader?.name ?? "—"}</strong>
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Users className="h-4 w-4 text-blush-500" />
                <span className="text-ink-700 dark:text-cream-200">
                  {(t.members?.length ?? 0)} thành viên
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <TeamFormModal
        open={showCreate || !!editing}
        team={editing}
        users={users?.data ?? []}
        onClose={() => { setShowCreate(false); setEditing(null); }}
      />

      <Modal
        open={!!confirmDel}
        onClose={() => setConfirmDel(null)}
        title="Xác nhận xoá team"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmDel(null)}>Hủy</Button>
            <Button variant="danger" loading={delMutation.isPending} onClick={() => confirmDel && delMutation.mutate(confirmDel.id)}>
              Xoá
            </Button>
          </div>
        }
      >
        <p className="text-ink-700 dark:text-cream-200">
          Xoá team <strong>"{confirmDel?.name}"</strong>? Tất cả thành viên sẽ bị bỏ team (timesheets không bị xoá).
        </p>
      </Modal>
    </div>
  );
}

function TeamFormModal({ open, team, users, onClose }: { open: boolean; team: Team | null; users: { id: number; name: string; email: string; role: string }[]; onClose: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(team?.name ?? "");
  const [desc, setDesc] = useState(team?.description ?? "");
  const [leaderId, setLeaderId] = useState(team?.leader_user_id?.toString() ?? "");

  // Sync khi team đổi
  if (open && team && team.name !== name && team.id !== undefined && name === "") {
    setName(team.name);
    setDesc(team.description);
    setLeaderId(team.leader_user_id?.toString() ?? "");
  }

  const mutation = useMutation({
    mutationFn: () => {
      const body = {
        name,
        description: desc,
        leader_user_id: leaderId ? Number(leaderId) : null,
      };
      return team ? payrollApi.updateTeam(team.id, body) : payrollApi.createTeam(body);
    },
    onSuccess: () => {
      toast.success(team ? "Đã cập nhật team" : "Đã tạo team");
      void qc.invalidateQueries({ queryKey: ["payroll", "teams"] });
      onClose();
      setName(""); setDesc(""); setLeaderId("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Modal
      open={open}
      onClose={() => { onClose(); setName(""); setDesc(""); setLeaderId(""); }}
      title={team ? "Sửa team" : "Tạo team mới"}
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Hủy</Button>
          <Button onClick={() => mutation.mutate()} loading={mutation.isPending} disabled={!name.trim()}>
            {team ? "Lưu" : "Tạo"}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Input label="Tên team" required value={name} onChange={(e) => setName(e.target.value)} placeholder="VD: Team Decor A" />
        <Textarea label="Mô tả" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Mô tả ngắn về team..." />
        <Select
          label="Leader (trưởng nhóm)"
          value={leaderId}
          onChange={(e) => setLeaderId(e.target.value)}
          options={[
            { value: "", label: "-- Chưa chọn leader --" },
            ...users.map((u) => ({ value: String(u.id), label: `${u.name} (${u.email})` })),
          ]}
          hint="User được chọn sẽ tự động được nâng quyền lên 'leader'"
        />
      </div>
    </Modal>
  );
}

// ====================== STAFF PROFILES TAB ======================

function StaffTab() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<StaffProfile | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showInvite, setShowInvite] = useState(false);

  const { data: profiles, isLoading } = useQuery({
    queryKey: ["payroll", "staff-profiles"],
    queryFn: payrollApi.listStaffProfiles,
  });

  const { data: teams } = useQuery({
    queryKey: ["payroll", "teams"],
    queryFn: payrollApi.listTeams,
  });

  const { data: users } = useQuery({
    queryKey: ["admin", "users", "role-user"],
    queryFn: () => adminApi.listUsers(1, 100, undefined, "user"),
  });

  const delMutation = useMutation({
    mutationFn: (userId: number) => payrollApi.deleteStaffProfile(userId),
    onSuccess: () => {
      toast.success("Đã xoá hồ sơ");
      void qc.invalidateQueries({ queryKey: ["payroll", "staff-profiles"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" leftIcon={<LinkIcon className="h-4 w-4" />} onClick={() => setShowInvite(true)}>
          Tạo link mời
        </Button>
        <Button leftIcon={<UserPlus className="h-4 w-4" />} onClick={() => setShowCreate(true)}>
          Thêm hồ sơ nhân viên
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Spinner className="h-8 w-8" /></div>
      ) : !profiles || profiles.length === 0 ? (
        <EmptyState
          icon={<DollarSign className="h-8 w-8" />}
          title="Chưa có hồ sơ nhân viên"
          description="Thêm hồ sơ để set mức lương theo giờ cho từng nhân viên."
          action={<Button onClick={() => setShowCreate(true)}>Thêm hồ sơ</Button>}
        />
      ) : (
        <div className="rounded-2xl bg-white dark:bg-plum-800 border border-cream-200 dark:border-plum-700 shadow-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-ink-500 dark:text-cream-200/60 bg-cream-50 dark:bg-plum-900/40">
                <tr>
                  <th className="px-4 py-3">Nhân viên</th>
                  <th className="px-4 py-3 text-right">Lương/giờ</th>
                  <th className="px-4 py-3 text-right">Hệ số OT</th>
                  <th className="px-4 py-3">Giờ hành chính</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200 dark:divide-plum-700">
                {profiles.map((p) => (
                  <tr key={p.user_id} className="hover:bg-cream-50 dark:hover:bg-plum-700/30">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink-900 dark:text-cream-100">{p.user?.name}</p>
                      <p className="text-xs text-ink-500 dark:text-cream-200/60">{p.user?.email}</p>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-gold-600 dark:text-gold-300">{formatVND(p.hourly_rate)}</td>
                    <td className="px-4 py-3 text-right">×{p.ot_multiplier.toFixed(1)}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-ink-700 dark:text-cream-200">
                        <Clock className="h-3.5 w-3.5 text-blush-500" />
                        {String(p.work_start_hour).padStart(2, "0")}:00 – {String(p.work_end_hour).padStart(2, "0")}:00
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1">
                        <button onClick={() => setEditing(p)} className="p-2 rounded-md hover:bg-cream-100 dark:hover:bg-plum-700">
                          <Edit className="h-4 w-4 text-ink-600 dark:text-cream-200" />
                        </button>
                        <button onClick={() => delMutation.mutate(p.user_id)} className="p-2 rounded-md text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <StaffProfileModal
        open={showCreate || !!editing}
        profile={editing}
        users={users?.data ?? []}
        onClose={() => { setShowCreate(false); setEditing(null); }}
      />
      <StaffInviteModal
        open={showInvite}
        teams={teams ?? []}
        onClose={() => setShowInvite(false)}
      />
    </div>
  );
}

function StaffProfileModal({ open, profile, users, onClose }: {
  open: boolean;
  profile: StaffProfile | null;
  users: { id: number; name: string; email: string }[];
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [userId, setUserId] = useState(profile?.user_id.toString() ?? "");
  const [rate, setRate] = useState(profile?.hourly_rate ?? 40000);
  const [otMul, setOtMul] = useState(profile?.ot_multiplier ?? 1.5);
  const [startH, setStartH] = useState(profile?.work_start_hour ?? 9);
  const [endH, setEndH] = useState(profile?.work_end_hour ?? 18);
  const selectableUsers =
    profile?.user && !users.some((u) => u.id === profile.user_id)
      ? [{ id: profile.user_id, name: profile.user.name, email: profile.user.email }, ...users]
      : users;

  const mutation = useMutation({
    mutationFn: () =>
      payrollApi.upsertStaffProfile({
        user_id: Number(userId),
        team_id: null,
        hourly_rate: rate,
        ot_multiplier: otMul,
        work_start_hour: startH,
        work_end_hour: endH,
      }),
    onSuccess: () => {
      toast.success(profile ? "Đã cập nhật" : "Đã thêm hồ sơ");
      void qc.invalidateQueries({ queryKey: ["payroll", "staff-profiles"] });
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={profile ? "Sửa hồ sơ nhân viên" : "Thêm hồ sơ nhân viên"}
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Hủy</Button>
          <Button onClick={() => mutation.mutate()} loading={mutation.isPending} disabled={!userId}>
            {profile ? "Lưu" : "Thêm"}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Select
          label="Nhân viên"
          required
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          disabled={!!profile}
          options={[
            { value: "", label: "-- Chọn user --" },
            ...selectableUsers.map((u) => ({ value: String(u.id), label: `${u.name} (${u.email})` })),
          ]}
          hint={profile ? "Không thể đổi user của hồ sơ đã tạo" : "User được chọn sẽ được nâng quyền 'staff'"}
        />
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Lương / giờ (VND)"
            type="number"
            required
            min={0}
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
          />
          <Input
            label="Hệ số OT"
            type="number"
            required
            step={0.1}
            min={1}
            value={otMul}
            onChange={(e) => setOtMul(Number(e.target.value))}
            hint="Mặc định 1.5x (chuẩn lao động VN)"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Giờ hành chính bắt đầu"
            type="number"
            min={0}
            max={23}
            value={startH}
            onChange={(e) => setStartH(Number(e.target.value))}
            hint="VD: 9 (9h sáng)"
          />
          <Input
            label="Giờ hành chính kết thúc"
            type="number"
            min={0}
            max={23}
            value={endH}
            onChange={(e) => setEndH(Number(e.target.value))}
            hint="VD: 18 (6h chiều)"
          />
        </div>
        <p className="text-xs text-ink-500 dark:text-cream-200/60 bg-cream-100 dark:bg-plum-900/50 p-3 rounded-lg">
          Ngoài khung {startH}:00 – {endH}:00 sẽ được tính là <strong>tăng ca (OT)</strong> với hệ số ×{otMul}. Nghỉ trưa 12:00 – 13:00 không tính lương.
        </p>
      </div>
    </Modal>
  );
}

function StaffInviteModal({ open, teams, onClose }: {
  open: boolean;
  teams: Team[];
  onClose: () => void;
}) {
  const [role, setRole] = useState<"staff" | "leader">("staff");
  const [teamId, setTeamId] = useState("");
  const [rate, setRate] = useState(40000);
  const [otMul, setOtMul] = useState(1.5);
  const [startH, setStartH] = useState(9);
  const [endH, setEndH] = useState(18);
  const [maxUses, setMaxUses] = useState(10);
  const [expiresInDays, setExpiresInDays] = useState(14);
  const [inviteLink, setInviteLink] = useState("");

  const mutation = useMutation({
    mutationFn: () =>
      payrollApi.createStaffInvite({
        role,
        team_id: role === "leader" && teamId ? Number(teamId) : null,
        hourly_rate: rate,
        ot_multiplier: otMul,
        work_start_hour: startH,
        work_end_hour: endH,
        max_uses: role === "leader" ? 1 : maxUses,
        expires_in_days: expiresInDays,
      }),
    onSuccess: (invite) => {
      const link = `${window.location.origin}/login?invite=${encodeURIComponent(invite.token)}&redirect=${encodeURIComponent("/staff/timesheet")}`;
      setInviteLink(link);
      toast.success("Đã tạo link mời");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const close = () => {
    onClose();
    setInviteLink("");
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      toast.success("Đã copy link");
    } catch {
      toast.error("Không copy được link");
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Tạo link mời nhân sự"
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={close}>Đóng</Button>
          <Button onClick={() => mutation.mutate()} loading={mutation.isPending}>
            Tạo link
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Quyền"
            value={role}
            onChange={(e) => {
              const nextRole = e.target.value as "staff" | "leader";
              setRole(nextRole);
              if (nextRole === "staff") setTeamId("");
              if (nextRole === "leader") setMaxUses(1);
            }}
            options={[
              { value: "staff", label: "Nhân viên" },
              { value: "leader", label: "Trưởng nhóm" },
            ]}
          />
          {role === "leader" && (
            <Select
              label="Team"
              value={teamId}
              onChange={(e) => setTeamId(e.target.value)}
              options={[
                { value: "", label: "-- Chưa gán team --" },
                ...teams.map((t) => ({ value: String(t.id), label: t.name })),
              ]}
              hint="Nếu chọn team, người nhận link sẽ thành leader của team."
            />
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Lương / giờ (VND)"
            type="number"
            min={0}
            required
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
          />
          <Input
            label="Hệ số OT"
            type="number"
            min={1}
            step={0.1}
            required
            value={otMul}
            onChange={(e) => setOtMul(Number(e.target.value))}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Giờ HC bắt đầu"
            type="number"
            min={0}
            max={23}
            value={startH}
            onChange={(e) => setStartH(Number(e.target.value))}
          />
          <Input
            label="Giờ HC kết thúc"
            type="number"
            min={0}
            max={23}
            value={endH}
            onChange={(e) => setEndH(Number(e.target.value))}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Số lượt dùng"
            type="number"
            min={1}
            max={500}
            value={role === "leader" ? 1 : maxUses}
            disabled={role === "leader"}
            onChange={(e) => setMaxUses(Number(e.target.value))}
            hint={role === "leader" ? "Leader link chỉ dùng 1 lần." : "Dùng cho nhiều nhân viên cùng team."}
          />
          <Input
            label="Hết hạn sau"
            type="number"
            min={1}
            max={365}
            value={expiresInDays}
            onChange={(e) => setExpiresInDays(Number(e.target.value))}
            hint="Số ngày"
          />
        </div>

        {inviteLink && (
          <div className="rounded-lg border border-sage-200 bg-sage-50 p-3 dark:border-sage-800 dark:bg-sage-900/20">
            <p className="text-sm font-semibold text-sage-700 dark:text-sage-300">Link mời đã tạo</p>
            <div className="mt-2 flex gap-2">
              <input
                readOnly
                value={inviteLink}
                className="input-base rounded-lg text-xs"
                onFocus={(e) => e.currentTarget.select()}
              />
              <Button type="button" variant="outline" leftIcon={<Copy className="h-4 w-4" />} onClick={copyLink}>
                Copy
              </Button>
            </div>
            <p className="mt-2 text-xs text-sage-700 dark:text-sage-300">
              Người nhận link có thể đăng nhập tài khoản cũ hoặc chuyển sang đăng ký tài khoản mới.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
