import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Calendar, MapPin, Plus, Trash2, Wallet } from "lucide-react";
import { projectsApi } from "@/api/endpoints";
import { Button } from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatDate, formatVND } from "@/lib/format";
import type { ProjectStatus } from "@/types/api";

const statusOptions: Array<{ value: ProjectStatus | ""; label: string }> = [
  { value: "planning", label: "Đang lên kế hoạch" },
  { value: "confirmed", label: "Đã xác nhận" },
  { value: "completed", label: "Hoàn thành" },
  { value: "cancelled", label: "Đã huỷ" },
];

const statusToneMap: Record<ProjectStatus, "primary" | "success" | "warning" | "danger" | "gray"> = {
  planning: "primary",
  confirmed: "warning",
  completed: "success",
  cancelled: "danger",
};

const createSchema = z.object({
  project_name: z.string().min(2, "Tên dự án ít nhất 2 ký tự").max(200),
  wedding_date: z.string().optional(),
  location: z.string().max(255).optional(),
  budget: z.number().min(0, "Ngân sách >= 0").optional().or(z.nan().transform(() => undefined)),
  status: z.enum(["planning", "confirmed", "completed", "cancelled"]).optional(),
  notes: z.string().optional(),
});
type CreateForm = z.infer<typeof createSchema>;

export default function ProjectsPage() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{ id: number; name: string } | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => projectsApi.list(1, 50),
  });

  const form = useForm<CreateForm>({
    resolver: zodResolver(createSchema),
    defaultValues: { status: "planning" },
  });

  const createMutation = useMutation({
    mutationFn: (d: CreateForm) =>
      projectsApi.create({
        project_name: d.project_name,
        wedding_date: d.wedding_date ? new Date(d.wedding_date).toISOString() : null,
        location: d.location || "",
        budget: d.budget ?? 0,
        status: d.status,
      }),
    onSuccess: () => {
      toast.success("Tạo dự án thành công!");
      void qc.invalidateQueries({ queryKey: ["projects"] });
      setModalOpen(false);
      form.reset({ status: "planning" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => projectsApi.remove(id),
    onSuccess: () => {
      toast.success("Đã xoá dự án");
      void qc.invalidateQueries({ queryKey: ["projects"] });
      setConfirmDelete(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="container-max py-8">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold">Dự án cưới của tôi</h1>
          <p className="text-ink-600 mt-1">Quản lý các dự án cưới và ngân sách của bạn</p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
          Tạo dự án mới
        </Button>
      </div>

      {isLoading ? (
        <Spinner className="h-8 w-8 mx-auto mt-12" />
      ) : !data || data.data.length === 0 ? (
        <EmptyState
          title="Chưa có dự án nào"
          description="Tạo dự án cưới đầu tiên để bắt đầu lên kế hoạch và theo dõi ngân sách."
          action={
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
              Tạo dự án mới
            </Button>
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {data.data.map((p) => (
            <Card key={p.id} className="hover:shadow-md transition-shadow">
              <CardBody>
                <div className="flex items-start justify-between mb-3">
                  <Badge tone={statusToneMap[p.status]}>{statusOptions.find((s) => s.value === p.status)?.label}</Badge>
                  <button
                    onClick={() => setConfirmDelete({ id: p.id, name: p.project_name })}
                    className="p-1.5 rounded-md text-ink-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                    aria-label="Xoá dự án"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <Link to={`/projects/${p.id}`}>
                  <h3 className="font-semibold text-lg text-ink-900 hover:text-accent-600 transition-colors line-clamp-2">
                    {p.project_name}
                  </h3>
                </Link>
                <div className="mt-3 space-y-1.5 text-sm text-ink-600">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-ink-400" />
                    <span>{p.wedding_date ? formatDate(p.wedding_date) : "Chưa đặt ngày"}</span>
                  </div>
                  {p.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-ink-400" />
                      <span className="truncate">{p.location}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-ink-400" />
                    <span className="font-semibold text-ink-900">{formatVND(p.budget)}</span>
                  </div>
                </div>
                <Link to={`/projects/${p.id}`} className="block mt-4 pt-4 border-t border-cream-200 dark:border-plum-700">
                  <Button variant="outline" fullWidth size="sm">
                    Xem chi tiết
                  </Button>
                </Link>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Tạo dự án cưới mới"
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Hủy</Button>
            <Button onClick={form.handleSubmit((d) => createMutation.mutate(d))} loading={createMutation.isPending}>
              Tạo dự án
            </Button>
          </div>
        }
      >
        <form className="space-y-4">
          <Input
            label="Tên dự án"
            required
            placeholder="Đám cưới Alice & Bob"
            error={form.formState.errors.project_name?.message}
            {...form.register("project_name")}
          />
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Ngày cưới (dự kiến)"
              type="date"
              error={form.formState.errors.wedding_date?.message}
              {...form.register("wedding_date")}
            />
            <Input
              label="Ngân sách (VND)"
              type="number"
              min={0}
              placeholder="50000000"
              error={form.formState.errors.budget?.message}
              {...form.register("budget", { valueAsNumber: true })}
            />
          </div>
          <Input
            label="Địa điểm"
            placeholder="vd: Khách sạn Sheraton Hà Nội"
            error={form.formState.errors.location?.message}
            {...form.register("location")}
          />
          <Select
            label="Trạng thái"
            options={statusOptions.map((s) => ({ value: s.value || "planning", label: s.label }))}
            {...form.register("status")}
          />
          <Textarea
            label="Ghi chú"
            placeholder="Mô tả thêm về dự án..."
            rows={3}
            {...form.register("notes")}
          />
        </form>
      </Modal>

      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Xác nhận xoá"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmDelete(null)}>Hủy</Button>
            <Button
              variant="danger"
              loading={deleteMutation.isPending}
              onClick={() => confirmDelete && deleteMutation.mutate(confirmDelete.id)}
            >
              Xoá
            </Button>
          </div>
        }
      >
        <p className="text-ink-700">
          Bạn có chắc muốn xoá dự án <strong>"{confirmDelete?.name}"</strong>? Tất cả dịch vụ đã thêm sẽ bị xoá theo. Hành động này không thể hoàn tác.
        </p>
      </Modal>
    </div>
  );
}
