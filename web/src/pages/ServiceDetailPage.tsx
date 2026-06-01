import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Heart, MapPin, Plus, Tag } from "lucide-react";
import toast from "react-hot-toast";
import { servicesApi, reviewsApi, favoritesApi, projectsApi } from "@/api/endpoints";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Spinner";
import { Badge } from "@/components/ui/Badge";
import { StarRating } from "@/components/ui/StarRating";
import { Modal } from "@/components/ui/Modal";
import { Textarea, Select } from "@/components/ui/Input";
import { ReviewItem } from "@/components/feature/ReviewItem";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatVND } from "@/lib/format";
import { useFavoriteToggle } from "@/hooks/useFavoriteToggle";
import type { ReviewSort } from "@/types/api";

const PLACEHOLDER =
  "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D'http%3A//www.w3.org/2000/svg'%20viewBox%3D'0%200%20800%20600'%3E%3Crect%20fill%3D'%23fce7f3'%20width%3D'800'%20height%3D'600'/%3E%3Ctext%20x%3D'400'%20y%3D'300'%20text-anchor%3D'middle'%20fill%3D'%23db2777'%20font-family%3D'Georgia'%20font-size%3D'36'%20dy%3D'.3em'%3EGenZ%20L%C3%A0m%20C%C6%B0%E1%BB%9Bi%3C/text%3E%3C/svg%3E";

export default function ServiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const serviceId = Number(id);
  const { isAuthenticated } = useAuth();
  const qc = useQueryClient();

  const [sort, setSort] = useState<ReviewSort>("newest");
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [imgError, setImgError] = useState(false);

  const { data: service, isLoading, isError } = useQuery({
    queryKey: ["services", serviceId],
    queryFn: () => servicesApi.get(serviceId),
    enabled: Number.isFinite(serviceId),
  });

  const { data: reviewsData } = useQuery({
    queryKey: ["reviews", serviceId, sort],
    queryFn: () => reviewsApi.list(serviceId, sort, 1, 20),
    enabled: Number.isFinite(serviceId),
  });

  const { data: favorites } = useQuery({
    queryKey: ["favorites"],
    queryFn: favoritesApi.list,
    enabled: isAuthenticated,
  });
  const isFavorite = useMemo(
    () => (favorites ?? []).some((f) => f.service_id === serviceId),
    [favorites, serviceId]
  );
  const { toggle } = useFavoriteToggle();

  if (isLoading) return <div className="container-max py-16"><Spinner className="h-8 w-8 mx-auto" /></div>;
  if (isError || !service)
    return (
      <div className="container-max py-16">
        <EmptyState
          title="Không tìm thấy dịch vụ"
          description="Dịch vụ có thể đã bị xoá hoặc không tồn tại."
          action={<Link to="/services"><Button>Quay lại danh sách</Button></Link>}
        />
      </div>
    );

  const reviews = reviewsData?.data ?? [];
  const avgRating = reviews.length > 0 ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;
  const src = imgError || !service.image_url ? PLACEHOLDER : service.image_url;

  return (
    <div className="container-max py-8">
      <Link to="/services" className="inline-flex items-center gap-1.5 text-sm text-ink-600 hover:text-accent-600 mb-4">
        <ArrowLeft className="h-4 w-4" />
        Quay lại danh sách
      </Link>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-ink-100">
            <img src={src} alt={service.name} onError={() => setImgError(true)} className="w-full h-full object-cover" />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Badge tone="primary">{service.category}</Badge>
              {service.provider && (
                <span className="inline-flex items-center gap-1 text-sm text-ink-500 dark:text-cream-200/60">
                  <MapPin className="h-3.5 w-3.5" />
                  {service.provider}
                </span>
              )}
            </div>
            <h1 className="text-3xl md:text-4xl font-bold mb-2">{service.name}</h1>
            {reviews.length > 0 && (
              <div className="flex items-center gap-2 mb-3">
                <StarRating value={Math.round(avgRating)} readOnly size="sm" />
                <span className="text-sm text-ink-600">
                  {avgRating.toFixed(1)} · {reviews.length} đánh giá
                </span>
              </div>
            )}
            <div className="prose prose-sm max-w-none mt-4">
              <p className="text-ink-700 whitespace-pre-line leading-relaxed">
                {service.description || "Chưa có mô tả chi tiết. Vui lòng liên hệ nhà cung cấp."}
              </p>
            </div>
          </div>

          {/* Reviews */}
          <Card>
            <CardHeader className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h2 className="text-xl font-semibold">Đánh giá ({reviews.length})</h2>
                <p className="text-sm text-ink-500 dark:text-cream-200/60 mt-0.5">Phản hồi từ các cặp đôi đã sử dụng</p>
              </div>
              <div className="flex items-center gap-2">
                <Select
                  className="w-44"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as ReviewSort)}
                  options={[
                    { value: "newest", label: "Mới nhất" },
                    { value: "oldest", label: "Cũ nhất" },
                    { value: "highest", label: "Đánh giá cao" },
                    { value: "lowest", label: "Đánh giá thấp" },
                  ]}
                />
                {isAuthenticated && (
                  <Button size="sm" onClick={() => setReviewModalOpen(true)}>
                    Viết đánh giá
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardBody className="py-0">
              {reviews.length === 0 ? (
                <p className="py-8 text-center text-sm text-ink-500 dark:text-cream-200/60">
                  Chưa có đánh giá nào. Hãy là người đầu tiên!
                </p>
              ) : (
                <div>
                  {reviews.map((r) => (
                    <ReviewItem key={r.id} review={r} />
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>

        {/* Sidebar pricing */}
        <aside className="space-y-4">
          <Card className="sticky top-24">
            <CardBody>
              <p className="text-xs text-ink-400 uppercase tracking-wide mb-1">Giá tham khảo</p>
              <p className="text-3xl font-bold text-accent-600 mb-4">{formatVND(service.price)}</p>
              <div className="space-y-2">
                {isAuthenticated ? (
                  <>
                    <Button fullWidth leftIcon={<Plus className="h-4 w-4" />} onClick={() => setAddModalOpen(true)}>
                      Thêm vào dự án
                    </Button>
                    <Button
                      fullWidth
                      variant="outline"
                      leftIcon={<Heart className={isFavorite ? "h-4 w-4 fill-accent-600 text-accent-600" : "h-4 w-4"} />}
                      onClick={() => void toggle(serviceId, isFavorite)}
                    >
                      {isFavorite ? "Đã yêu thích" : "Thêm yêu thích"}
                    </Button>
                  </>
                ) : (
                  <Link to="/login" className="block">
                    <Button fullWidth>Đăng nhập để thêm vào dự án</Button>
                  </Link>
                )}
              </div>
              <div className="mt-5 pt-5 border-t border-cream-200 dark:border-plum-700 space-y-2 text-sm">
                <div className="flex items-center gap-2 text-ink-600">
                  <Tag className="h-4 w-4 text-ink-400" />
                  <span>Danh mục: <strong className="text-ink-900">{service.category}</strong></span>
                </div>
                {service.provider && (
                  <div className="flex items-center gap-2 text-ink-600">
                    <MapPin className="h-4 w-4 text-ink-400" />
                    <span>Nhà cung cấp: <strong className="text-ink-900">{service.provider}</strong></span>
                  </div>
                )}
              </div>
            </CardBody>
          </Card>
        </aside>
      </div>

      <ReviewModal open={reviewModalOpen} onClose={() => setReviewModalOpen(false)} serviceId={serviceId} onSuccess={() => {
        void qc.invalidateQueries({ queryKey: ["reviews", serviceId] });
      }} />
      <AddToProjectModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        serviceId={serviceId}
        serviceName={service.name}
      />
    </div>
  );
}

// ===== Sub-modals =====

function ReviewModal({
  open,
  onClose,
  serviceId,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  serviceId: number;
  onSuccess: () => void;
}) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const mutation = useMutation({
    mutationFn: () => reviewsApi.create(serviceId, { rating, comment: comment.trim() || undefined }),
    onSuccess: () => {
      toast.success("Cảm ơn bạn đã đánh giá!");
      onSuccess();
      onClose();
      setComment("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Viết đánh giá"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Hủy</Button>
          <Button onClick={() => mutation.mutate()} loading={mutation.isPending}>
            Gửi đánh giá
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <p className="text-sm font-medium text-ink-700 mb-2">Đánh giá của bạn</p>
          <StarRating value={rating} onChange={setRating} size="lg" />
        </div>
        <Textarea
          label="Nhận xét"
          placeholder="Chia sẻ trải nghiệm của bạn về dịch vụ này..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={2000}
          hint={`${comment.length}/2000`}
        />
        <p className="text-xs text-ink-500 dark:text-cream-200/60">
          Nếu bạn đã đánh giá dịch vụ này trước đó, đánh giá mới sẽ thay thế đánh giá cũ.
        </p>
      </div>
    </Modal>
  );
}

function AddToProjectModal({
  open,
  onClose,
  serviceId,
  serviceName,
}: {
  open: boolean;
  onClose: () => void;
  serviceId: number;
  serviceName: string;
}) {
  const qc = useQueryClient();
  const [projectId, setProjectId] = useState<string>("");
  const [quantity, setQuantity] = useState(1);

  const { data: projects } = useQuery({
    queryKey: ["projects"],
    queryFn: () => projectsApi.list(1, 100),
    enabled: open,
  });

  const mutation = useMutation({
    mutationFn: () => projectsApi.addService(Number(projectId), { service_id: serviceId, quantity }),
    onSuccess: () => {
      toast.success(`Đã thêm "${serviceName}" vào dự án`);
      void qc.invalidateQueries({ queryKey: ["projects"] });
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Thêm vào dự án cưới"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Hủy</Button>
          <Button onClick={() => mutation.mutate()} loading={mutation.isPending} disabled={!projectId}>
            Thêm vào dự án
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {!projects || projects.data.length === 0 ? (
          <EmptyState
            title="Bạn chưa có dự án nào"
            description="Tạo một dự án cưới trước để thêm dịch vụ này."
            action={<Link to="/projects" onClick={onClose}><Button>Tạo dự án</Button></Link>}
          />
        ) : (
          <>
            <Select
              label="Chọn dự án"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              options={[
                { value: "", label: "-- Chọn dự án --" },
                ...projects.data.map((p) => ({ value: String(p.id), label: p.project_name })),
              ]}
            />
            <div>
              <label className="text-sm font-medium text-ink-700 block mb-1.5">Số lượng</label>
              <input
                type="number"
                min={1}
                max={1000}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                className="input-base"
              />
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
