import type { ReactNode } from "react";
import { Heart, Sparkles } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/lib/cn";

// Ảnh cưới cho hero collage (polaroid). Trang trí — load từ Unsplash.
const PHOTOS = [
  "https://images.unsplash.com/photo-1519741497674-611481863552?w=520&q=80",
  "https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=520&q=80",
];

function Polaroid({ src, className, caption }: { src: string; className?: string; caption?: string }) {
  return (
    <div className={cn("absolute w-44 rounded-md bg-white p-2 pb-7 shadow-polaroid", className)}>
      <img
        src={src}
        alt=""
        className="h-40 w-full rounded-sm object-cover bg-pink-50"
        onError={(e) => ((e.target as HTMLImageElement).style.opacity = "0.3")}
      />
      {caption && (
        <p className="script absolute inset-x-0 bottom-1 text-center text-base text-pink-500">{caption}</p>
      )}
    </div>
  );
}

// Layout 2 cột cho trang Auth: hero collage (trái, ẩn mobile) + nội dung form (phải).
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-[#FFF1F4] dark:bg-plum-900 lg:grid-cols-2">
      {/* Hero — chỉ hiện desktop */}
      <div className="relative hidden flex-col justify-center overflow-hidden px-12 py-10 lg:flex">
        <div className="pointer-events-none absolute -left-12 -top-16 h-72 w-72 rounded-full bg-pink-200/50 blur-3xl dark:bg-pink-500/10" />
        <div className="pointer-events-none absolute -bottom-10 right-0 h-72 w-72 rounded-full bg-rose-200/50 blur-3xl dark:bg-rose-500/10" />

        <div className="relative z-10">
          <Logo variant="stacked" showTagline className="mb-10" />

          {/* Collage polaroid */}
          <div className="relative mb-14 h-60 w-full max-w-sm">
            <Polaroid src={PHOTOS[0]} className="left-0 top-0 -rotate-6" caption="Happy Wedding Day!" />
            <Polaroid src={PHOTOS[1]} className="left-44 top-8 rotate-6" />
            <Heart className="absolute -left-3 top-2 h-7 w-7 animate-float fill-pink-400 text-pink-400" />
            <Heart className="absolute left-36 -top-3 h-5 w-5 fill-rose-300 text-rose-300" />
            <Sparkles className="absolute -right-2 top-4 h-7 w-7 animate-sparkle text-pink-400" />
          </div>

          <h2 className="font-display text-4xl font-extrabold leading-none text-pink-500">GenZ</h2>
          <h3 className="font-display mt-1 text-3xl font-bold leading-snug text-ink-900 dark:text-cream-100">
            Làm cưới<br />
            Dễ thương<br />
            Hết nấc <span className="align-middle">😊</span>
          </h3>
          <p className="mt-4 max-w-xs text-sm text-ink-600 dark:text-cream-200/70">
            Cùng GenZ-Làm cưới hiện thực hóa ngày trọng đại theo cách của bạn 💕
          </p>
        </div>
      </div>

      {/* Form */}
      <div className="relative flex flex-col items-center justify-center gap-6 overflow-hidden p-4 py-8 sm:p-8">
        {/* Trang trí nền nhẹ cho cả mobile (không để trống trải) */}
        <div className="pointer-events-none absolute -right-16 top-0 h-56 w-56 rounded-full bg-pink-200/40 blur-3xl dark:bg-pink-500/10 lg:hidden" />
        {/* Logo + branding cho mobile (hero bị ẩn) */}
        <div className="relative z-10 lg:hidden">
          <Logo variant="stacked" showTagline />
        </div>
        <div className="relative z-10 w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}

// Nút CTA hồng tươi (GenZ) cho trang Auth — tách khỏi Button theme dusty.
export function AuthSubmit({ children, loading, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) {
  return (
    <button
      {...rest}
      disabled={loading || rest.disabled}
      className="w-full rounded-xl bg-pink-500 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-pink-600 focus:outline-none focus:ring-2 focus:ring-pink-400 focus:ring-offset-2 disabled:opacity-60 dark:focus:ring-offset-plum-800"
    >
      {loading ? "Đang xử lý…" : children}
    </button>
  );
}

// Divider "hoặc đăng nhập với email"
export function AuthDivider({ label }: { label: string }) {
  return (
    <div className="my-4 flex items-center gap-3 text-xs text-ink-400 dark:text-cream-200/50">
      <span className="h-px flex-1 bg-cream-200 dark:bg-plum-700" />
      {label}
      <span className="h-px flex-1 bg-cream-200 dark:bg-plum-700" />
    </div>
  );
}
