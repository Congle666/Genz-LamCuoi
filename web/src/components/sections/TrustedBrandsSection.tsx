import { motion } from "framer-motion";
import { Sparkle } from "@/components/ui/Decorations";

const brands = [
  "Wedding Pro",
  "Hoa Tươi Sài Gòn",
  "Lumière",
  "Minimal Decor",
  "Sweet Home",
  "Garden Wedding",
  "Memory Lane",
  "Luxury Cars",
];

export function TrustedBrandsSection() {
  return (
    <section className="relative bg-cream-100 dark:bg-plum-900 py-10 border-y border-cream-200 dark:border-plum-800 transition-colors">
      <div className="container-max">
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center script text-2xl text-blush-500 dark:text-blush-300 mb-6 flex items-center justify-center gap-2"
        >
          <Sparkle className="w-3 h-3 text-gold-400" />
          50+ nhà cung cấp tin cậy đồng hành
          <Sparkle className="w-3 h-3 text-gold-400" />
        </motion.p>
        <div className="relative overflow-hidden">
          <div className="flex gap-12 animate-marquee whitespace-nowrap">
            {[...brands, ...brands].map((b, i) => (
              <div
                key={i}
                className="flex items-center gap-2 text-xl font-display italic text-ink-400 dark:text-ink-500 hover:text-blush-500 dark:hover:text-blush-300 transition-colors"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-gold-400" />
                {b}
              </div>
            ))}
          </div>
          <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-cream-100 dark:from-plum-900 to-transparent pointer-events-none" />
          <div className="absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-cream-100 dark:from-plum-900 to-transparent pointer-events-none" />
        </div>
      </div>
    </section>
  );
}
