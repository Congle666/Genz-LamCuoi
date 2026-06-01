import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Flower2,
  Wine,
  Camera,
  Sofa,
  Church,
  Car,
  Gift,
  Package,
  type LucideIcon,
} from "lucide-react";
import { WatercolorBlob } from "@/components/ui/Decorations";

interface Category {
  slug: string;
  name: string;
  icon: LucideIcon;
  desc: string;
  count: string;
  tone: "blush" | "gold" | "sage";
}

const categories: Category[] = [
  { slug: "cong-chao", name: "Cổng chào", icon: Flower2, desc: "Hoa tươi · đèn LED · neon", count: "24 dịch vụ", tone: "blush" },
  { slug: "ban-tiec", name: "Bàn tiệc", icon: Wine, desc: "Cổ điển · sang trọng", count: "18 dịch vụ", tone: "gold" },
  { slug: "phong-cuoi", name: "Phông cưới", icon: Camera, desc: "Background chụp ảnh", count: "15 dịch vụ", tone: "sage" },
  { slug: "phong-khach", name: "Phòng khách", icon: Sofa, desc: "Boho · minimal · vintage", count: "12 dịch vụ", tone: "blush" },
  { slug: "buc-le", name: "Bục lễ", icon: Church, desc: "Ngoài trời · rustic", count: "9 dịch vụ", tone: "sage" },
  { slug: "xe-hoa", name: "Xe hoa", icon: Car, desc: "Mercedes · BMW · Rolls", count: "11 dịch vụ", tone: "gold" },
  { slug: "hoa-cuoi", name: "Hoa cưới", icon: Gift, desc: "Cầm tay · cài áo", count: "16 dịch vụ", tone: "blush" },
  { slug: "tron-goi", name: "Trọn gói", icon: Package, desc: "Combo full đám cưới", count: "8 dịch vụ", tone: "gold" },
];

const toneClasses = {
  blush: { bg: "bg-blush-100 dark:bg-blush-900/30", icon: "text-blush-600 dark:text-blush-300", accent: "text-blush-600 dark:text-blush-300", border: "hover:border-blush-300 dark:hover:border-blush-500/40" },
  gold: { bg: "bg-gold-100 dark:bg-gold-900/30", icon: "text-gold-600 dark:text-gold-300", accent: "text-gold-600 dark:text-gold-300", border: "hover:border-gold-300 dark:hover:border-gold-500/40" },
  sage: { bg: "bg-sage-100 dark:bg-sage-900/30", icon: "text-sage-600 dark:text-sage-300", accent: "text-sage-600 dark:text-sage-300", border: "hover:border-sage-300 dark:hover:border-sage-500/40" },
};

export function ServiceCategoriesSection() {
  return (
    <section className="relative py-20 md:py-28 bg-cream-200 dark:bg-plum-800 overflow-hidden transition-colors">
      <WatercolorBlob tone="gold" className="absolute top-10 right-10 w-80 h-80 opacity-40 dark:opacity-20" aria-hidden="true" />

      <div className="container-max relative">
        <div className="flex items-end justify-between flex-wrap gap-4 mb-12">
          <div>
            <motion.span
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="script text-2xl text-blush-500 dark:text-blush-300"
            >
              ~ Danh mục ~
            </motion.span>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="mt-3 text-display-xl font-display font-bold text-ink-900 dark:text-cream-100"
            >
              Tìm gói trang trí{" "}
              <span className="italic text-blush-gradient">phù hợp</span>
              <br className="hidden md:block" /> với bạn ✿
            </motion.h2>
          </div>
          <Link
            to="/services"
            className="group inline-flex items-center gap-1 text-sm font-semibold text-ink-700 dark:text-ink-300 hover:text-blush-600 dark:hover:text-blush-300 transition-colors"
          >
            Xem tất cả
            <ArrowUpRight className="h-4 w-4 group-hover:rotate-45 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {categories.map((cat, i) => {
            const Icon = cat.icon;
            const t = toneClasses[cat.tone];
            return (
              <motion.div
                key={cat.slug}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
                whileHover={{ y: -6 }}
              >
                <Link
                  to={`/services?category=${cat.slug}`}
                  className={`group relative block rounded-3xl overflow-hidden bg-white dark:bg-plum-900 border border-cream-200 dark:border-plum-700 shadow-soft hover:shadow-soft-lg ${t.border} transition-all`}
                >
                  <div className="relative p-6 flex flex-col gap-5">
                    <div className="flex items-start justify-between">
                      <div className={`w-16 h-16 rounded-2xl ${t.bg} flex items-center justify-center group-hover:scale-110 group-hover:rotate-6 transition-transform duration-300`}>
                        <Icon className={`h-8 w-8 ${t.icon}`} />
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-ink-300 dark:text-ink-600 group-hover:text-blush-500 group-hover:-translate-y-1 group-hover:translate-x-1 transition-all" />
                    </div>

                    <div>
                      <h3 className="font-display font-bold text-ink-900 dark:text-cream-100 text-xl">{cat.name}</h3>
                      <p className="text-xs text-ink-600 dark:text-cream-200/80 mt-1">{cat.desc}</p>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-cream-200 dark:border-plum-700">
                      <span className={`script text-base ${t.accent}`}>{cat.count}</span>
                      <span className="text-lg opacity-50">✿</span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
