import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { ArrowLeft, Calendar, Edit, MapPin, Plus, Trash2, Wallet } from "lucide-react";
import { projectsApi, servicesApi } from "@/api/endpoints";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Spinner";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Input, Select } from "@/components/ui/Input";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatDate, formatVND, toDateInput } from "@/lib/format";
import type { ProjectStatus, Service } from "@/types/api";

const statusOptions: Array<{ value: ProjectStatus; label: string }> = [
  { value: "planning", label: "Đang lên kế hoạch" },
  { value: "confirmed", label: "Đã xác nhận" },
  { value: "completed", label: "Hoàn thành" },
  { value: "cancelled", label: "Đã huỷ" },
];

const statusToneMap: Record<ProjectStatus, "primary" | "success" | "warning" | "danger"> = {
  planning: "primary",
  confirmed: "warning",
  completed: "success",
  cancelled: "danger",
};

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const projectId = Number(id);
  const qc = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [now] = useState(() => Date.now());

  const { data, isLoading, isError } = useQuery({
    queryKey: ["projects", projectId],
    queryFn: () => projectsApi.get(projectId),
    enabled: Number.isFinite(projectId),
  });

  const removeServiceMutation = useMutation({
    mutationFn: (serviceId: number) => projectsApi.removeService(projectId, serviceId),
    onSuccess: () => {
      toast.success("Đã xoá dịch vụ khỏi dự án");
      void qc.invalidateQueries({ queryKey: ["projects", projectId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading)
    return <div className="container-max py-16"><Spinner className="h-8 w-8 mx-auto" /></div>;
  if (isError || !data)
    return (
      <div className="container-max py-16">
        <EmptyState
          title="Không tìm thấy dự án"
          action={<Link to="/projects"><Button>Quay lại danh sách</Button></Link>}
        />
      </div>
    );

  const { project, total_cost } = data;
  const daysToWedding = project.wedding_date
    ? Math.ceil((new Date(project.wedding_date).getTime() - now) / (1000 * 60 * 60 * 24))
    : null;

  const budgetUsedPct = project.budget > 0 ? Math.min(100, (total_cost / project.budget) * 100) : 0;
  const overBudget = total_cost > project.budget && project.budget > 0;

  return (
    <div className="container-max py-8">
      <Link to="/projects" className="inline-flex items-center gap-1.5 text-sm text-ink-600 hover:text-accent-600 mb-4">
        <ArrowLeft className="h-4 w-4" />
        Quay lại danh sách dự án
      </Link>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardBody>
              <div className="flex items-start justify-between flex-wrap gap-3">
                <div className="flex-1">
                  <Badge tone={statusToneMap[project.status]} className="mb-2">
                    {statusOptions.find((s) => s.value === project.status)?.label}
                  </Badge>
                  <h1 className="text-3xl font-bold">{project.project_name}</h1>
                  <div className="mt-3 grid sm:grid-cols-2 gap-2 text-sm text-ink-600">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-ink-400" />
                      <span>
                        {project.wedding_date ? formatDate(project.wedding_date) : "Chưa đặt ngày"}
                        {daysToWedding !== null && daysToWedding > 0 && (
                          <span className="ml-2 text-accent-600 font-medium">
                            (còn {daysToWedding} ngày)
                          </span>
                        )}
                      </span>
                    </div>
                    {project.location && (
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-ink-400" />
                        <span>{project.location}</span>
                      </div>
                    )}
                  </div>
                </div>
                <Button variant="outline" size="sm" leftIcon={<Edit className="h-4 w-4" />} onClick={() => setEditOpen(true)}>
                  Chỉnh sửa
                </Button>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader className="flex items-center justify-between">
              <h2 className="font-semibold text-lg">Dịch vụ trong dự án</h2>
              <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setAddOpen(true)}>
                Thêm dịch vụ
              </Button>
            </CardHeader>
            <CardBody className="p-0">
              {!project.project_services || project.project_services.length === 0 ? (
                <EmptyState
                  title="Chưa có dịch vụ nào"
                  description="Thêm các dịch vụ trang trí vào dự án để theo dõi tổng chi phí."
                  action={
                    <Link to="/services">
                      <Button variant="outline">Khám phá dịch vụ</Button>
                    </Link>
                  }
                />
              ) : (
                <ul className="divide-y divide-gray-100">
                  {project.project_services.map((ps) => (
                    <li key={ps.id} className="p-4 flex items-start gap-4 hover:bg-ink-50 transition-colors">
                      <div className="flex-1 min-w-0">
                        <Link
                          to={`/services/${ps.service_id}`}
                          className="font-medium text-ink-900 hover:text-accent-600 line-clamp-1"
                        >
                          {ps.service?.name ?? `Dịch vụ #${ps.service_id}`}
                        </Link>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-ink-500 dark:text-cream-200/60">
                          {ps.service?.category && <Badge tone="gray">{ps.service.category}</Badge>}
                          <span>SL: <strong>{ps.quantity}</strong></span>
                          {ps.service && <span>Đơn giá: <strong>{formatVND(ps.service.price)}</strong></span>}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-semibold text-accent-600">{formatVND(ps.total_price)}</p>
                        <button
                          onClick={() => removeServiceMutation.mutate(ps.service_id)}
                          className="mt-1 text-xs text-red-600 hover:underline inline-flex items-center gap-1"
                        >
                          <Trash2 className="h-3 w-3" />
                          Xoá
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card className="sticky top-24">
            <CardHeader>
              <h2 className="font-semibold flex items-center gap-2">
                <Wallet className="h-5 w-5 text-accent-600" />
                Tổng kết ngân sách
              </h2>
            </CardHeader>
            <CardBody className="space-y-4">
              <div>
                <p className="text-xs text-ink-500 dark:text-cream-200/60 uppercase tracking-wide mb-0.5">Ngân sách</p>
                <p className="text-xl font-bold text-ink-900">{formatVND(project.budget)}</p>
              </div>
              <div>
                <p className="text-xs text-ink-500 dark:text-cream-200/60 uppercase tracking-wide mb-0.5">Đã chi (dự kiến)</p>
                <p className={`text-2xl font-bold ${overBudget ? "text-red-600" : "text-accent-600"}`}>
                  {formatVND(total_cost)}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-500 dark:text-cream-200/60 uppercase tracking-wide mb-0.5">Còn lại</p>
                <p className={`text-lg font-semibold ${overBudget ? "text-red-600" : "text-emerald-600"}`}>
                  {formatVND(project.budget - total_cost)}
                </p>
              </div>
              {project.budget > 0 && (
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-ink-500 dark:text-cream-200/60">Sử dụng</span>
                    <span className={`font-medium ${overBudget ? "text-red-600" : "text-ink-700"}`}>
                      {budgetUsedPct.toFixed(0)}%
                    </span>
                  </div>
                  <div className="h-2 bg-ink-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${overBudget ? "bg-red-500" : "bg-gradient-to-r from-accent-500 to-accent-500"}`}
                      style={{ width: `${budgetUsedPct}%` }}
                    />
                  </div>
                  {overBudget && (
                    <p className="mt-1.5 text-xs text-red-600 font-medium">
                      ⚠️ Vượt ngân sách {formatVND(total_cost - project.budget)}
                    </p>
                  )}
                </div>
              )}
            </CardBody>
          </Card>
        </aside>
      </div>

      <EditProjectModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        project={project}
        onSuccess={() => {
          void qc.invalidateQueries({ queryKey: ["projects", projectId] });
          void qc.invalidateQueries({ queryKey: ["projects"] });
        }}
      />
      <AddServiceModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        projectId={projectId}
        onSuccess={() => {
          void qc.invalidateQueries({ queryKey: ["projects", projectId] });
        }}
      />

    </div>
  );
}

// ===== Edit project modal =====

function EditProjectModal({
  open,
  onClose,
  project,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  project: { id: number; project_name: string; wedding_date: string | null; location: string; budget: number; status: ProjectStatus };
  onSuccess: () => void;
}) {
  const [name, setName] = useState(project.project_name);
  const [date, setDate] = useState(toDateInput(project.wedding_date));
  const [location, setLocation] = useState(project.location);
  const [budget, setBudget] = useState(project.budget);
  const [status, setStatus] = useState<ProjectStatus>(project.status);

  const mutation = useMutation({
    mutationFn: () =>
      projectsApi.update(project.id, {
        project_name: name,
        wedding_date: date ? new Date(date).toISOString() : null,
        location,
        budget,
        status,
      }),
    onSuccess: () => {
      toast.success("Đã cập nhật dự án");
      onSuccess();
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Chỉnh sửa dự án"
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Hủy</Button>
          <Button onClick={() => mutation.mutate()} loading={mutation.isPending}>Lưu thay đổi</Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Input label="Tên dự án" required value={name} onChange={(e) => setName(e.target.value)} />
        <div className="grid sm:grid-cols-2 gap-4">
          <Input label="Ngày cưới" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <Input
            label="Ngân sách (VND)"
            type="number"
            min={0}
            value={budget}
            onChange={(e) => setBudget(Number(e.target.value))}
          />
        </div>
        <Input label="Địa điểm" value={location} onChange={(e) => setLocation(e.target.value)} />
        <Select
          label="Trạng thái"
          value={status}
          onChange={(e) => setStatus(e.target.value as ProjectStatus)}
          options={statusOptions}
        />
      </div>
    </Modal>
  );
}

// ===== Add service to project modal =====

function AddServiceModal({
  open,
  onClose,
  projectId,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  projectId: number;
  onSuccess: () => void;
}) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Service | null>(null);
  const [quantity, setQuantity] = useState(1);

  const { data: searchResults } = useQuery({
    queryKey: ["services", "search-for-project", search],
    queryFn: () => servicesApi.list({ q: search, page: 1, limit: 10 }),
    enabled: open,
  });

  const services = useMemo(() => searchResults?.data ?? [], [searchResults]);

  const mutation = useMutation({
    mutationFn: () => projectsApi.addService(projectId, { service_id: selected!.id, quantity }),
    onSuccess: () => {
      toast.success("Đã thêm dịch vụ vào dự án");
      onSuccess();
      onClose();
      setSelected(null);
      setQuantity(1);
      setSearch("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Thêm dịch vụ vào dự án"
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Hủy</Button>
          <Button onClick={() => mutation.mutate()} disabled={!selected} loading={mutation.isPending}>
            Thêm vào dự án
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Input
          label="Tìm dịch vụ"
          placeholder="Nhập tên hoặc danh mục..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="max-h-60 overflow-y-auto border rounded-lg divide-y">
          {services.length === 0 ? (
            <p className="text-sm text-ink-500 dark:text-cream-200/60 text-center py-6">Nhập từ khoá để tìm dịch vụ</p>
          ) : (
            services.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelected(s)}
                className={`w-full text-left px-4 py-3 flex items-center justify-between hover:bg-ink-50 transition-colors ${selected?.id === s.id ? "bg-accent-50" : ""}`}
              >
                <div className="min-w-0">
                  <p className="font-medium text-sm text-ink-900 truncate">{s.name}</p>
                  <p className="text-xs text-ink-500 dark:text-cream-200/60">{s.category}</p>
                </div>
                <span className="text-sm font-semibold text-accent-600">{formatVND(s.price)}</span>
              </button>
            ))
          )}
        </div>
        {selected && (
          <div className="bg-accent-50 border border-accent-100 rounded-lg p-3 space-y-3">
            <p className="text-sm">
              Đã chọn: <strong>{selected.name}</strong>
            </p>
            <div className="flex items-end gap-3">
              <div className="flex-1">
                <label className="text-xs text-ink-600 block mb-1">Số lượng</label>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                  className="input-base"
                />
              </div>
              <div className="text-right">
                <p className="text-xs text-ink-500 dark:text-cream-200/60">Tổng tạm tính</p>
                <p className="text-lg font-bold text-accent-600">{formatVND(selected.price * quantity)}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
