// Wedding-themed SVG decorations: hoa, lá, ribbon, sparkle, heart confetti
// Tất cả dùng currentColor để dễ đổi màu theo context.

import type { SVGProps } from "react";

export function EucalyptusBranch(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 120 200" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M60 200 Q 55 150 60 100 Q 65 50 60 0" stroke="currentColor" strokeWidth="1.5" />
      {/* Leaves alternating */}
      {[20, 50, 80, 110, 140, 170].map((y, i) => (
        <g key={y}>
          <ellipse
            cx={i % 2 === 0 ? 40 : 80}
            cy={y}
            rx="14"
            ry="7"
            fill="currentColor"
            opacity="0.7"
            transform={`rotate(${i % 2 === 0 ? -25 : 25} ${i % 2 === 0 ? 40 : 80} ${y})`}
          />
          <ellipse
            cx={i % 2 === 0 ? 35 : 85}
            cy={y - 12}
            rx="11"
            ry="5.5"
            fill="currentColor"
            opacity="0.5"
            transform={`rotate(${i % 2 === 0 ? -40 : 40} ${i % 2 === 0 ? 35 : 85} ${y - 12})`}
          />
        </g>
      ))}
    </svg>
  );
}

export function FloralCorner(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      {/* Curving stem */}
      <path
        d="M 10 190 Q 50 150 80 100 Q 110 50 190 10"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
        opacity="0.6"
      />
      {/* Rose 1 - big */}
      <g transform="translate(40 60)">
        <circle r="18" fill="currentColor" opacity="0.6" />
        <circle r="13" fill="currentColor" opacity="0.8" />
        <circle r="7" fill="currentColor" />
      </g>
      {/* Rose 2 - small */}
      <g transform="translate(120 30)">
        <circle r="12" fill="currentColor" opacity="0.5" />
        <circle r="7" fill="currentColor" opacity="0.8" />
      </g>
      {/* Leaves */}
      <ellipse cx="70" cy="110" rx="20" ry="8" fill="currentColor" opacity="0.5" transform="rotate(-30 70 110)" />
      <ellipse cx="100" cy="80" rx="16" ry="6" fill="currentColor" opacity="0.45" transform="rotate(20 100 80)" />
      <ellipse cx="150" cy="55" rx="14" ry="5" fill="currentColor" opacity="0.4" transform="rotate(-15 150 55)" />
    </svg>
  );
}

export function Sparkle(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M12 0 L13.5 9 L24 12 L13.5 15 L12 24 L10.5 15 L0 12 L10.5 9 Z" />
    </svg>
  );
}

export function HeartConfetti(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M12 21s-7-4.5-7-10.5C5 7 7.5 5 10 5c1.5 0 3 1 2 2 2-1 4 1 4 3 0 6-7 11-7 11z" />
    </svg>
  );
}

export function RibbonDivider(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 200 20" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M 0 10 Q 50 0 100 10 T 200 10" stroke="currentColor" strokeWidth="1.5" fill="none" />
      <circle cx="100" cy="10" r="3" fill="currentColor" />
      <circle cx="60" cy="6" r="1.5" fill="currentColor" opacity="0.6" />
      <circle cx="140" cy="14" r="1.5" fill="currentColor" opacity="0.6" />
    </svg>
  );
}

// Watercolor blob — soft pink/sage background decoration
export function WatercolorBlob({ tone = "blush", ...props }: SVGProps<SVGSVGElement> & { tone?: "blush" | "sage" | "gold" }) {
  const colors = {
    blush: "#F4A5B0",
    sage: "#B8C7A3",
    gold: "#DBB677",
  };
  return (
    <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" {...props}>
      <defs>
        <radialGradient id={`grad-${tone}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={colors[tone]} stopOpacity="0.55" />
          <stop offset="50%" stopColor={colors[tone]} stopOpacity="0.25" />
          <stop offset="100%" stopColor={colors[tone]} stopOpacity="0" />
        </radialGradient>
      </defs>
      <path
        d="M100,30 C150,30 175,70 170,110 C165,150 130,180 90,175 C50,170 25,135 30,95 C35,55 60,30 100,30 Z"
        fill={`url(#grad-${tone})`}
      />
    </svg>
  );
}
