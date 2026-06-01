// Logo "GenZ Làm Cưới — Wedding & Event"
// Default: SVG inline recreation của logo gốc (GZ monogram + diamond ring + sparkles).
// Nếu muốn dùng file PNG/SVG gốc: đặt vào public/logo.png hoặc public/logo-icon.svg
// rồi đổi prop `useImage` thành true (chi tiết bên dưới).

import { cn } from "@/lib/cn";

interface LogoIconProps {
  className?: string;
  /** Set true để dùng file public/logo-icon.png (logo gốc) thay vì SVG inline */
  useImage?: boolean;
}

/**
 * Logo icon only — chỉ phần "GZ monogram + diamond ring".
 * Dùng cho Navbar, Footer, favicon, social cards.
 */
export function LogoIcon({ className, useImage = false }: LogoIconProps) {
  if (useImage) {
    return <img src="/logo-icon.png" alt="GenZ Làm Cưới" className={cn("object-contain", className)} />;
  }
  return (
    <svg
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("select-none", className)}
      aria-label="GenZ Làm Cưới"
    >
      <defs>
        <linearGradient id="logoGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#DEC79A" />
          <stop offset="50%" stopColor="#B89472" />
          <stop offset="100%" stopColor="#9D7A5C" />
        </linearGradient>
        <linearGradient id="logoDiamond" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F5EAD4" />
          <stop offset="100%" stopColor="#B89472" />
        </linearGradient>
      </defs>

      {/* Sparkle top-right */}
      <g fill="url(#logoGold)" opacity="0.9">
        <path d="M 80 18 L 81.5 24 L 87 25 L 81.5 26 L 80 32 L 78.5 26 L 73 25 L 78.5 24 Z" />
        <path d="M 86 30 L 87 33 L 90 34 L 87 35 L 86 38 L 85 35 L 82 34 L 85 33 Z" opacity="0.7" />
        <circle cx="74" cy="20" r="1.2" />
      </g>

      {/* Letter G — stylized serif */}
      <path
        d="M 38 28
           C 25 28, 18 38, 18 50
           C 18 62, 25 72, 38 72
           C 46 72, 52 68, 54 62
           L 54 52
           L 40 52
           L 40 56
           L 49 56
           L 49 60
           C 47 64, 43 67, 38 67
           C 28 67, 23 60, 23 50
           C 23 40, 28 33, 38 33
           C 43 33, 47 35, 50 39
           L 54 36
           C 50 31, 45 28, 38 28 Z"
        fill="url(#logoGold)"
        stroke="url(#logoGold)"
        strokeWidth="0.5"
      />

      {/* Letter Z — overlapping the G */}
      <path
        d="M 55 30
           L 82 30
           L 82 34
           L 63 64
           L 82 64
           L 82 68
           L 55 68
           L 55 64
           L 74 34
           L 55 34 Z"
        fill="url(#logoGold)"
        opacity="0.92"
      />

      {/* Diamond ring (inside the G curve) */}
      <g transform="translate(36 48)">
        {/* Ring band */}
        <circle cx="0" cy="6" r="6.5" fill="none" stroke="url(#logoGold)" strokeWidth="1.6" />
        {/* Diamond on top */}
        <path d="M -3 -2 L 0 -6 L 3 -2 L 0 2 Z" fill="url(#logoDiamond)" stroke="url(#logoGold)" strokeWidth="0.5" />
        <path d="M -3 -2 L 3 -2" stroke="url(#logoGold)" strokeWidth="0.4" />
      </g>

      {/* Bottom curl flourish */}
      <path
        d="M 30 76 Q 50 82 70 76"
        stroke="url(#logoGold)"
        strokeWidth="1"
        fill="none"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

interface LogoProps {
  className?: string;
  variant?: "default" | "stacked" | "horizontal";
  showTagline?: boolean;
  useImage?: boolean;
}

/**
 * Full logo — icon + brand text "GenZ Làm Cưới" + tagline "Wedding & Event".
 *
 * Variants:
 * - default: icon trái + text phải (1 hàng)
 * - stacked: icon trên + text dưới (centered, dùng cho hero/auth pages)
 * - horizontal: same as default
 */
export function Logo({ className, variant = "default", showTagline = false, useImage = false }: LogoProps) {
  if (variant === "stacked") {
    return (
      <div className={cn("inline-flex flex-col items-center gap-2 text-center", className)}>
        <LogoIcon className="h-20 w-20" useImage={useImage} />
        <div>
          <p className="font-display font-bold text-2xl tracking-[0.15em] text-ink-900 dark:text-cream-100">
            GENZ LÀM CƯỚI
          </p>
          {showTagline && (
            <p className="text-xs tracking-[0.3em] uppercase text-ink-600 dark:text-cream-200/70 mt-1">
              Wedding & Event
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoIcon className="h-10 w-10 flex-shrink-0" useImage={useImage} />
      <div className="leading-none">
        <p className="font-display font-bold text-base tracking-[0.08em] text-ink-900 dark:text-cream-100">
          GENZ <span className="text-blush-gradient">LÀM CƯỚI</span>
        </p>
        {showTagline && (
          <p className="text-[9px] tracking-[0.3em] uppercase text-ink-600 dark:text-cream-200/70 mt-1">
            Wedding & Event
          </p>
        )}
      </div>
    </div>
  );
}
