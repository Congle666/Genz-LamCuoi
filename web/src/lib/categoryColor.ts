// Gán màu ổn định cho mỗi danh mục (hash tên → 1 màu trong palette).
// Giúp phân biệt danh mục trong bảng dịch vụ.

const PALETTE = [
  "bg-blush-100 text-blush-700 dark:bg-blush-900/30 dark:text-blush-300",
  "bg-gold-100 text-gold-700 dark:bg-gold-900/30 dark:text-gold-300",
  "bg-sage-100 text-sage-700 dark:bg-sage-900/30 dark:text-sage-300",
  "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
  "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
  "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300",
  "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300",
  "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
];

export function categoryColor(category: string): string {
  const key = (category || "").trim().toLowerCase();
  if (!key) return "bg-ink-100 text-ink-600 dark:bg-plum-700 dark:text-cream-200";
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return PALETTE[hash % PALETTE.length];
}
