import { useState } from "react";
import { motion } from "framer-motion";
import { Heart, Maximize2 } from "lucide-react";

const filters = [
  { id: "all", label: "Tất cả ✿" },
  { id: "boho", label: "Boho-chic" },
  { id: "classic", label: "Cổ điển" },
  { id: "modern", label: "Hiện đại" },
  { id: "rustic", label: "Rustic" },
];

const photos = [
  { id: 1, src: "https://images.unsplash.com/photo-1519741497674-611481863552?w=600", tag: "boho", height: "h-72", category: "Cổng chào" },
  { id: 2, src: "https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?w=600", tag: "classic", height: "h-96", category: "Bàn tiệc" },
  { id: 3, src: "https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=600", tag: "modern", height: "h-80", category: "Trọn gói" },
  { id: 4, src: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=600", tag: "rustic", height: "h-64", category: "Bục lễ" },
  { id: 5, src: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=600", tag: "modern", height: "h-96", category: "Phông cưới" },
  { id: 6, src: "https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=600", tag: "boho", height: "h-72", category: "Phòng khách" },
  { id: 7, src: "https://images.unsplash.com/photo-1525130413817-d45c1d127c42?w=600", tag: "modern", height: "h-64", category: "Xe hoa" },
  { id: 8, src: "https://images.unsplash.com/photo-1606216840836-9c9b9d3b1b87?w=600", tag: "boho", height: "h-80", category: "Hoa cưới" },
  { id: 9, src: "https://images.unsplash.com/photo-1606800052052-a08af7148866?w=600", tag: "rustic", height: "h-72", category: "Phụ kiện" },
];

export function GallerySection() {
  const [active, setActive] = useState("all");
  const filtered = active === "all" ? photos : photos.filter((p) => p.tag === active);

  return (
    <section className="relative py-20 md:py-28 bg-cream-200 dark:bg-plum-800 overflow-hidden transition-colors">
      <div className="container-max">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <motion.span
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="script text-2xl text-blush-500 dark:text-blush-300"
          >
            ~ Cảm hứng ~
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="mt-3 text-display-xl font-display font-bold text-ink-900 dark:text-cream-100"
          >
            Khám phá <span className="italic text-blush-gradient">phong cách</span>
            <br />
            của riêng bạn ✿
          </motion.h2>
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="mt-4 text-ink-600 dark:text-cream-200/80"
          >
            Lưu lại những ý tưởng yêu thích để xây dựng moodboard cho ngày trọng đại.
          </motion.p>
        </div>

        <div className="flex flex-wrap justify-center gap-2 mb-10">
          {filters.map((f) => (
            <button
              key={f.id}
              onClick={() => setActive(f.id)}
              className={`px-5 py-2 rounded-full text-sm font-semibold transition-all ${
                active === f.id
                  ? "bg-gradient-blush text-white shadow-blush"
                  : "bg-white dark:bg-plum-900 text-ink-700 dark:text-ink-200 border border-cream-300 dark:border-plum-700 hover:border-blush-300"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
          {filtered.map((p, i) => (
            <motion.div
              key={p.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: "-30px" }}
              transition={{ duration: 0.4, delay: (i % 8) * 0.05 }}
              className="break-inside-avoid group relative rounded-2xl overflow-hidden cursor-pointer bg-cream-300 dark:bg-plum-700 shadow-soft hover:shadow-soft-lg transition-shadow"
            >
              <img
                src={p.src}
                alt={p.category}
                loading="lazy"
                className={`w-full ${p.height} object-cover transition-transform duration-500 group-hover:scale-110`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-plum-900/90 via-plum-900/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

              <div className="absolute inset-0 p-4 flex flex-col justify-between opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <div className="flex justify-end gap-2">
                  <button className="w-9 h-9 rounded-full bg-white/90 dark:bg-plum-900/90 flex items-center justify-center text-blush-500 hover:bg-white transition-colors" aria-label="Yêu thích">
                    <Heart className="h-4 w-4" />
                  </button>
                  <button className="w-9 h-9 rounded-full bg-white/90 dark:bg-plum-900/90 flex items-center justify-center text-ink-700 hover:bg-white transition-colors" aria-label="Phóng to">
                    <Maximize2 className="h-4 w-4" />
                  </button>
                </div>
                <div>
                  <span className="inline-block px-3 py-1 rounded-full bg-white text-blush-600 text-[10px] font-bold uppercase tracking-wider mb-2">
                    {p.category}
                  </span>
                  <p className="text-white font-display italic">Phong cách {filters.find((f) => f.id === p.tag)?.label}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
