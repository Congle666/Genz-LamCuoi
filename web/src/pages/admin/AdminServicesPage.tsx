import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Edit, Plus, Search, Trash2, Image as ImageIcon, Upload, Loader2 } from "lucide-react";
import { servicesApi } from "@/api/endpoints";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Spinner } from "@/components/ui/Spinner";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatDate, formatVND } from "@/lib/format";
import { categoryColor } from "@/lib/categoryColor";
import { cn } from "@/lib/cn";
import type { Service } from "@/types/api";

const serviceSchema = z.object({
  name: z.string().min(2, "Tên ít nhất 2 ký tự").max(200),
  description: z.string().optional(),
  price: z.number().positive("Giá phải > 0"),
  category: z.string().min(1, "Vui lòng nhập danh mục").max(50),
  provider: z.string().max(100).optional(),
  image_url: z.string().optional(), // ảnh upload từ máy (path /api/uploads/...) hoặc URL cũ
});
type ServiceForm = z.infer<typeof serviceSchema>;

export default function AdminServicesPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Service | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [uploading, setUploading] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-services", page, search],
    queryFn: () => servicesApi.list({ page, limit: 10, q: search || undefined }),
  });

  const form = useForm<ServiceForm>({ resolver: zodResolver(serviceSchema) });

  const openCreate = () => {
    setEditing(null);
    setPreview("");
    form.reset({ name: "", description: "", price: 0, category: "", provider: "", image_url: "" });
    setModalOpen(true);
  };

  const openEdit = (svc: Service) => {
    setEditing(svc);
    setPreview(svc.image_url || "");
    form.reset({
      name: svc.name,
      description: svc.description,
      price: svc.price,
      category: svc.category,
      provider: svc.provider,
      image_url: svc.image_url,
    });
    setModalOpen(true);
  };

  const onPickImage = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await servicesApi.uploadImage(file);
      form.setValue("image_url", url);
      setPreview(url);
      toast.success("Đã tải ảnh lên");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const saveMutation = useMutation({
    mutationFn: (d: ServiceForm) => {
      const body = {
        name: d.name,
        description: d.description ?? "",
        price: d.price,
        category: d.category,
        provider: d.provider ?? "",
        image_url: d.image_url ?? "",
      };
      return editing ? servicesApi.update(editing.id, body) : servicesApi.create(body);
    },
    onSuccess: () => {
      toast.success(editing ? "Đã cập nhật dịch vụ" : "Đã tạo dịch vụ mới");
      void qc.invalidateQueries({ queryKey: ["admin-services"] });
      void qc.invalidateQueries({ queryKey: ["services"] });
      setModalOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => servicesApi.remove(id),
    onSuccess: () => {
      toast.success("Đã xoá dịch vụ");
      void qc.invalidateQueries({ queryKey: ["admin-services"] });
      void qc.invalidateQueries({ queryKey: ["services"] });
      setConfirmDelete(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink-900 dark:text-cream-100">
            Quản lý <span className="italic text-blush-gradient">dịch vụ</span>
          </h1>
          <p className="text-sm text-ink-600 dark:text-cream-200/70 mt-1">
            Thêm, sửa, xoá các gói trang trí trên hệ thống.
          </p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
          Thêm dịch vụ
        </Button>
      </div>

      <div className="rounded-2xl bg-white dark:bg-plum-800 border border-cream-200 dark:border-plum-700 shadow-soft overflow-hidden">
        <div className="p-4 border-b border-cream-200 dark:border-plum-700">
          <Input
            leftIcon={<Search className="h-4 w-4" />}
            placeholder="Tìm theo tên, mô tả..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        {isLoading ? (
          <div className="py-12 flex justify-center"><Spinner className="h-8 w-8" /></div>
        ) : !data || data.data.length === 0 ? (
          <EmptyState title="Chưa có dịch vụ" description="Nhấn 'Thêm dịch vụ' để tạo mới." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wider text-ink-500 dark:text-cream-200/60 bg-cream-50 dark:bg-plum-900/40">
                  <tr>
                    <th className="px-4 py-3 font-semibold w-16">Ảnh</th>
                    <th className="px-4 py-3 font-semibold">Tên dịch vụ</th>
                    <th className="px-4 py-3 font-semibold">Danh mục</th>
                    <th className="px-4 py-3 text-right font-semibold">Giá</th>
                    <th className="px-4 py-3 font-semibold">Nhà cung cấp</th>
                    <th className="px-4 py-3 font-semibold">Tạo lúc</th>
                    <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200 dark:divide-plum-700">
                  {data.data.map((s) => (
                    <tr key={s.id} className="hover:bg-cream-50 dark:hover:bg-plum-700/30 transition-colors">
                      <td className="px-4 py-2.5">
                        <Thumb url={s.image_url} />
                      </td>
                      <td className="px-4 py-2.5 max-w-[260px]">
                        <p className="font-semibold text-ink-900 dark:text-cream-100 truncate">{s.name}</p>
                        {s.description && (
                          <p className="text-xs text-ink-500 dark:text-cream-200/60 truncate">{s.description}</p>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", categoryColor(s.category))}>
                          {s.category || "—"}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold text-gold-600 dark:text-gold-300 whitespace-nowrap">{formatVND(s.price)}</td>
                      <td className="px-4 py-2.5 text-ink-600 dark:text-cream-200/80">{s.provider || "—"}</td>
                      <td className="px-4 py-2.5 text-ink-500 dark:text-cream-200/60 whitespace-nowrap">{formatDate(s.created_at)}</td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => openEdit(s)}
                            className="p-2 rounded-md hover:bg-cream-100 dark:hover:bg-plum-700 text-ink-600 dark:text-cream-200"
                            aria-label="Sửa"
                            title="Sửa"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setConfirmDelete(s)}
                            className="p-2 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600"
                            aria-label="Xoá"
                            title="Xoá"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data.meta.total_pages > 1 && (
              <div className="p-4 border-t border-cream-200 dark:border-plum-700">
                <Pagination page={page} totalPages={data.meta.total_pages} onPageChange={setPage} />
              </div>
            )}
          </>
        )}
      </div>

      {/* Create/Edit modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Sửa dịch vụ" : "Thêm dịch vụ mới"}
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Hủy</Button>
            <Button onClick={form.handleSubmit((d) => saveMutation.mutate(d))} loading={saveMutation.isPending}>
              {editing ? "Lưu thay đổi" : "Tạo dịch vụ"}
            </Button>
          </div>
        }
      >
        <form className="space-y-4">
          <Input
            label="Tên dịch vụ"
            required
            placeholder="vd: Cổng chào hoa hồng"
            error={form.formState.errors.name?.message}
            {...form.register("name")}
          />
          <Textarea
            label="Mô tả"
            placeholder="Mô tả chi tiết về dịch vụ..."
            rows={3}
            {...form.register("description")}
          />
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Giá (VND)"
              required
              type="number"
              min={1}
              error={form.formState.errors.price?.message}
              {...form.register("price", { valueAsNumber: true })}
            />
            <Input
              label="Danh mục"
              required
              placeholder="vd: cong-chao, ban-tiec"
              error={form.formState.errors.category?.message}
              {...form.register("category")}
            />
          </div>
          <Input
            label="Nhà cung cấp"
            placeholder="vd: Hoa Tươi Saigon"
            error={form.formState.errors.provider?.message}
            {...form.register("provider")}
          />
          <div>
            <span className="text-sm font-medium text-ink-700 dark:text-cream-200">Ảnh dịch vụ</span>
            <div className="mt-1.5 flex items-center gap-4">
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-cream-200 dark:border-plum-700 bg-cream-50 dark:bg-plum-900 flex items-center justify-center">
                {preview ? (
                  <img src={preview} alt="" className="h-full w-full object-cover" onError={(e) => ((e.target as HTMLImageElement).style.opacity = "0.25")} />
                ) : (
                  <ImageIcon className="h-7 w-7 text-ink-300 dark:text-cream-200/40" />
                )}
              </div>
              <div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-cream-300 dark:border-plum-600 px-3 py-2 text-sm font-medium text-ink-700 dark:text-cream-200 hover:bg-cream-100 dark:hover:bg-plum-700">
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {preview ? "Đổi ảnh" : "Tải ảnh từ máy"}
                  <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={(e) => onPickImage(e.target.files?.[0])} />
                </label>
                <p className="mt-1.5 text-xs text-ink-500 dark:text-cream-200/60">JPG/PNG/WEBP/GIF, tối đa 5MB.</p>
              </div>
            </div>
          </div>
        </form>
      </Modal>

      {/* Confirm delete */}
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
        <p className="text-ink-700 dark:text-cream-200">
          Xác nhận xoá dịch vụ <strong>"{confirmDelete?.name}"</strong>? Hành động không thể hoàn tác.
        </p>
        <p className="mt-2 text-xs text-ink-500 dark:text-cream-200/60">
          Lưu ý: nếu dịch vụ đã được thêm vào dự án của user, backend sẽ chặn xoá (RESTRICT).
        </p>
      </Modal>
    </div>
  );
}

function Thumb({ url }: { url: string }) {
  if (!url) {
    return (
      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-cream-100 text-ink-300 dark:bg-plum-900 dark:text-cream-200/40">
        <ImageIcon className="h-5 w-5" />
      </div>
    );
  }
  return (
    <img
      src={url}
      alt=""
      loading="lazy"
      className="h-12 w-12 rounded-lg object-cover bg-cream-100 dark:bg-plum-900"
      onError={(e) => {
        const t = e.target as HTMLImageElement;
        t.onerror = null;
        t.style.opacity = "0.25";
      }}
    />
  );
}
