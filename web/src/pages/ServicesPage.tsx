import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { servicesApi, favoritesApi } from "@/api/endpoints";
import { ServiceCard } from "@/components/feature/ServiceCard";
import { Input, Select } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Pagination } from "@/components/ui/Pagination";
import { Spinner } from "@/components/ui/Spinner";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAuth } from "@/context/AuthContext";
import { useFavoriteToggle } from "@/hooks/useFavoriteToggle";
import type { ServiceFilter } from "@/types/api";

const sortOptions = [
  { value: "newest", label: "Mới nhất" },
  { value: "price_asc", label: "Giá: Thấp đến cao" },
  { value: "price_desc", label: "Giá: Cao đến thấp" },
];

export default function ServicesPage() {
  const [params, setParams] = useSearchParams();
  const { isAuthenticated } = useAuth();

  const [searchInput, setSearchInput] = useState(params.get("q") ?? "");
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Debounce search input -> URL params
  useEffect(() => {
    const t = setTimeout(() => {
      const next = new URLSearchParams(params);
      if (searchInput) next.set("q", searchInput);
      else next.delete("q");
      next.delete("page");
      if (next.toString() !== params.toString()) setParams(next, { replace: true });
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const filter: ServiceFilter = useMemo(() => {
    const f: ServiceFilter = {
      page: Number(params.get("page") || 1),
      limit: 12,
    };
    const cat = params.get("category");
    if (cat) f.category = cat;
    const minP = params.get("min_price");
    if (minP) f.min_price = Number(minP);
    const maxP = params.get("max_price");
    if (maxP) f.max_price = Number(maxP);
    const q = params.get("q");
    if (q) f.q = q;
    const s = params.get("sort") as ServiceFilter["sort"] | null;
    if (s) f.sort = s;
    return f;
  }, [params]);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["services", filter],
    queryFn: () => servicesApi.list(filter),
    staleTime: 60 * 1000,
  });

  const { data: favorites } = useQuery({
    queryKey: ["favorites"],
    queryFn: favoritesApi.list,
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
  });
  const favoriteIds = useMemo(
    () => new Set((favorites ?? []).map((f) => f.service_id)),
    [favorites]
  );
  const { toggle } = useFavoriteToggle();

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value === null || value === "") next.delete(key);
    else next.set(key, value);
    if (key !== "page") next.delete("page");
    setParams(next);
  };

  const resetFilters = () => {
    setSearchInput("");
    setParams(new URLSearchParams());
  };

  const hasActiveFilters =
    !!params.get("category") || !!params.get("min_price") || !!params.get("max_price") || !!params.get("q");

  return (
    <div className="container-max py-8">
      <header className="mb-8">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-50 dark:bg-accent-500/10 text-accent-700 dark:text-accent-400 text-xs font-semibold tracking-wide uppercase mb-3">
          <span className="w-1.5 h-1.5 rounded-full bg-accent-500 animate-pulse" />
          Marketplace
        </span>
        <h1 className="text-display-lg font-extrabold text-ink-900 dark:text-white">
          Dịch vụ <span className="text-accent-gradient">trang trí cưới</span>
        </h1>
        <p className="mt-2 text-ink-500 dark:text-ink-400 max-w-2xl">
          Khám phá các gói trang trí cưới phù hợp với phong cách của bạn — từ cổ điển sang trọng đến hiện đại tối giản.
        </p>
      </header>

      <div className="flex flex-col md:flex-row gap-3 mb-6">
        <div className="flex-1">
          <Input
            leftIcon={<Search className="h-4 w-4" />}
            placeholder="Tìm theo tên dịch vụ, mô tả..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <div className="md:w-56">
          <Select
            value={params.get("sort") ?? "newest"}
            onChange={(e) => setParam("sort", e.target.value === "newest" ? null : e.target.value)}
            options={sortOptions}
          />
        </div>
        <Button
          variant="outline"
          leftIcon={<SlidersHorizontal className="h-4 w-4" />}
          onClick={() => setFiltersOpen((v) => !v)}
        >
          Bộ lọc
        </Button>
      </div>

      {filtersOpen && (
        <div className="mb-6 p-5 bg-white dark:bg-ink-900 rounded-xl border border-ink-200 dark:border-ink-800 shadow-sm grid sm:grid-cols-3 gap-4">
          <Input
            label="Danh mục"
            placeholder="vd: cong-chao, ban-tiec"
            value={params.get("category") ?? ""}
            onChange={(e) => setParam("category", e.target.value)}
          />
          <Input
            label="Giá tối thiểu (VND)"
            type="number"
            min={0}
            value={params.get("min_price") ?? ""}
            onChange={(e) => setParam("min_price", e.target.value)}
          />
          <Input
            label="Giá tối đa (VND)"
            type="number"
            min={0}
            value={params.get("max_price") ?? ""}
            onChange={(e) => setParam("max_price", e.target.value)}
          />
          {hasActiveFilters && (
            <div className="sm:col-span-3">
              <Button variant="ghost" size="sm" leftIcon={<X className="h-4 w-4" />} onClick={resetFilters}>
                Xoá tất cả bộ lọc
              </Button>
            </div>
          )}
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-16"><Spinner className="h-8 w-8" /></div>
      ) : isError ? (
        <EmptyState
          title="Lỗi tải dữ liệu"
          description={(error as Error)?.message}
          action={<Button onClick={() => location.reload()}>Tải lại</Button>}
        />
      ) : !data || data.data.length === 0 ? (
        <EmptyState
          title="Không tìm thấy dịch vụ"
          description="Thử điều chỉnh bộ lọc hoặc từ khoá tìm kiếm."
          action={hasActiveFilters && <Button variant="outline" onClick={resetFilters}>Xoá bộ lọc</Button>}
        />
      ) : (
        <>
          <div className="flex items-center justify-between mb-6">
            <p className="text-sm text-ink-500 dark:text-ink-400">
              Tìm thấy <strong className="text-ink-900 dark:text-white">{data.meta.total}</strong> dịch vụ
              {hasActiveFilters && (
                <button onClick={resetFilters} className="ml-3 text-accent-600 dark:text-accent-400 hover:underline">
                  Xoá bộ lọc
                </button>
              )}
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.data.map((s) => (
              <ServiceCard
                key={s.id}
                service={s}
                isFavorite={favoriteIds.has(s.id)}
                onToggleFavorite={isAuthenticated ? (id) => void toggle(id, favoriteIds.has(id)) : undefined}
              />
            ))}
          </div>
          <div className="mt-10">
            <Pagination
              page={data.meta.page}
              totalPages={data.meta.total_pages}
              onPageChange={(p) => setParam("page", String(p))}
            />
          </div>
        </>
      )}
    </div>
  );
}
