import { Link } from "react-router-dom";
import { ArrowUpRight, Heart, MapPin, Star } from "lucide-react";
import { useState } from "react";
import type { Service } from "@/types/api";
import { formatVND } from "@/lib/format";
import { cn } from "@/lib/cn";

interface ServiceCardProps {
  service: Service;
  isFavorite?: boolean;
  onToggleFavorite?: (id: number) => void;
}

const PLACEHOLDER =
  "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D'http%3A//www.w3.org/2000/svg'%20viewBox%3D'0%200%20400%20300'%3E%3Crect%20fill%3D'%2318181b'%20width%3D'400'%20height%3D'300'/%3E%3Ctext%20x%3D'200'%20y%3D'150'%20text-anchor%3D'middle'%20fill%3D'%23ec4899'%20font-family%3D'Georgia'%20font-size%3D'24'%20dy%3D'.3em'%3EGenZ%20L%C3%A0m%20C%C6%B0%E1%BB%9Bi%3C/text%3E%3C/svg%3E";

export function ServiceCard({ service, isFavorite, onToggleFavorite }: ServiceCardProps) {
  const [imgError, setImgError] = useState(false);
  const src = imgError || !service.image_url ? PLACEHOLDER : service.image_url;
  // pseudo-random rating per id để demo (replace bằng real average sau)
  const rating = (4.5 + ((service.id * 7) % 5) / 10).toFixed(1);
  const reviewCount = 30 + (service.id * 13) % 200;

  return (
    <Link
      to={`/services/${service.id}`}
      className="group relative flex flex-col rounded-3xl bg-white dark:bg-plum-900 border border-cream-300 dark:border-plum-700 overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-blush-300 dark:hover:border-blush-500/40 hover:shadow-soft-lg"
    >
      {/* Image section with overlay */}
      <div className="relative aspect-[5/4] overflow-hidden bg-cream-200 dark:bg-plum-800">
        <img
          src={src}
          alt={service.name}
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
        />

        {/* Gradient overlay - subtle when normal, stronger on hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950/70 via-ink-950/10 to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-300" />

        {/* Top row: category badge + favorite */}
        <div className="absolute top-3 inset-x-3 flex items-start justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full glass text-white text-[11px] font-semibold uppercase tracking-wider backdrop-blur-md">
            <span className="w-1.5 h-1.5 rounded-full bg-accent-400" />
            {service.category}
          </span>
          {onToggleFavorite && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onToggleFavorite(service.id);
              }}
              className={cn(
                "w-9 h-9 rounded-full backdrop-blur-md flex items-center justify-center transition-all hover:scale-110",
                isFavorite
                  ? "bg-accent-500 text-white shadow-blush"
                  : "bg-white/20 text-white hover:bg-white/30"
              )}
              aria-label={isFavorite ? "Bỏ yêu thích" : "Thêm yêu thích"}
            >
              <Heart className={cn("h-4 w-4", isFavorite && "fill-white")} />
            </button>
          )}
        </div>

        {/* Bottom row: rating overlay */}
        <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full glass text-white text-xs backdrop-blur-md">
          <Star className="h-3 w-3 fill-accent-400 text-accent-400" />
          <span className="font-semibold">{rating}</span>
          <span className="text-white/70">({reviewCount})</span>
        </div>

        {/* Floating price badge */}
        <div className="absolute -bottom-4 right-4 px-4 py-2 rounded-full bg-gradient-blush text-white text-sm font-bold shadow-blush">
          {formatVND(service.price)}
        </div>
      </div>

      {/* Content section */}
      <div className="flex-1 flex flex-col p-5 pt-7">
        <h3 className="font-display font-bold text-lg text-ink-900 dark:text-white line-clamp-1 group-hover:text-accent-600 dark:group-hover:text-accent-400 transition-colors">
          {service.name}
        </h3>
        <p className="mt-1.5 text-sm text-ink-500 dark:text-ink-400 line-clamp-2 min-h-[2.5rem] leading-relaxed">
          {service.description || "Liên hệ để biết thêm chi tiết về dịch vụ này."}
        </p>

        <div className="mt-4 pt-4 border-t border-cream-200 dark:border-plum-700 flex items-center justify-between">
          {service.provider ? (
            <div className="flex items-center gap-1.5 text-xs text-ink-500 dark:text-ink-400 min-w-0">
              <MapPin className="h-3.5 w-3.5 text-accent-500 flex-shrink-0" />
              <span className="truncate">{service.provider}</span>
            </div>
          ) : (
            <span className="text-xs text-ink-400">GenZ Verified</span>
          )}
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent-600 dark:text-accent-400 group-hover:gap-2 transition-all">
            Xem chi tiết
            <ArrowUpRight className="h-3.5 w-3.5 group-hover:rotate-45 transition-transform" />
          </span>
        </div>
      </div>
    </Link>
  );
}
