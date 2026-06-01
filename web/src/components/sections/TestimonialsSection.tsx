import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import { EucalyptusBranch, WatercolorBlob } from "@/components/ui/Decorations";

const testimonials = [
  {
    name: "Minh & Linh",
    location: "Hà Nội",
    weddingDate: "12 · 02 · 2025",
    avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&h=200&fit=crop",
    quote: "Trang trí cực kỳ tinh tế, đội ngũ nhiệt tình. Ngày cưới của tụi mình hoàn hảo từng góc nhỏ — đúng concept Boho-chic luôn!",
  },
  {
    name: "Quân & Mai",
    location: "TP. HCM",
    weddingDate: "20 · 11 · 2024",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop",
    quote: "Lần đầu lo đám cưới, hơi stress. May có GenZ Làm Cưới hỗ trợ từ A-Z. Tính ngân sách thông minh giúp tụi mình tiết kiệm được 30%!",
  },
  {
    name: "Hùng & Trang",
    location: "Đà Nẵng",
    weddingDate: "08 · 03 · 2025",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop",
    quote: "App đẹp, UX mượt. Filter dịch vụ nhanh, đánh giá rõ ràng. Đặt được nhà cung cấp ưng ý chỉ trong 1 buổi tối ngồi với người yêu.",
  },
];

export function TestimonialsSection() {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => setIdx((i) => (i + 1) % testimonials.length), 6000);
    return () => clearTimeout(t);
  }, [idx, paused]);

  const current = testimonials[idx];

  return (
    <section
      className="relative py-20 md:py-28 bg-cream-100 dark:bg-plum-900 overflow-hidden transition-colors"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <WatercolorBlob tone="gold" className="absolute top-0 left-0 w-96 h-96 opacity-40 dark:opacity-20" aria-hidden="true" />
      <EucalyptusBranch className="absolute top-20 right-10 w-16 h-24 text-sage-400 opacity-50 animate-sway" aria-hidden="true" />

      <div className="container-max relative">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <motion.span
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="script text-2xl text-blush-500 dark:text-blush-300"
          >
            ~ Love stories ~
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="mt-3 text-display-xl font-display font-bold text-ink-900 dark:text-cream-100"
          >
            500+ câu chuyện
            <br />
            <span className="italic text-blush-gradient">đã được kể.</span>
          </motion.h2>
        </div>

        <div className="relative max-w-4xl mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={idx}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="relative rounded-[2rem] p-8 md:p-12 bg-white dark:bg-plum-800 shadow-soft-lg border border-cream-200 dark:border-plum-700 overflow-hidden"
            >
              <Quote className="absolute top-6 right-6 h-24 w-24 text-blush-100 dark:text-blush-900/40" />
              <div className="relative">
                <div className="flex items-center gap-1 mb-4">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star key={i} className="h-4 w-4 fill-gold-400 text-gold-400" />
                  ))}
                </div>
                <p className="text-xl md:text-2xl font-display italic leading-relaxed text-ink-800 dark:text-cream-100">
                  "{current.quote}"
                </p>
                <div className="mt-8 flex items-center gap-3">
                  <img
                    src={current.avatar}
                    alt={current.name}
                    className="w-14 h-14 rounded-full object-cover border-2 border-blush-200 dark:border-blush-700"
                  />
                  <div>
                    <p className="font-display font-bold text-ink-900 dark:text-cream-100 text-lg">{current.name}</p>
                    <p className="script text-blush-500 dark:text-blush-300 text-base leading-none">
                      {current.location} · {current.weddingDate}
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="mt-6 flex items-center justify-center gap-4">
            <button
              onClick={() => setIdx((i) => (i - 1 + testimonials.length) % testimonials.length)}
              className="w-10 h-10 rounded-full bg-white dark:bg-plum-800 border border-cream-300 dark:border-plum-700 text-ink-700 dark:text-cream-200 hover:border-blush-400 hover:text-blush-600 dark:hover:text-blush-300 transition-colors flex items-center justify-center shadow-sm"
              aria-label="Trước"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2">
              {testimonials.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setIdx(i)}
                  className={`h-2 rounded-full transition-all ${i === idx ? "bg-gradient-blush w-8" : "bg-cream-300 dark:bg-plum-700 w-2 hover:bg-blush-200"}`}
                  aria-label={`Chuyển testimonial ${i + 1}`}
                />
              ))}
            </div>
            <button
              onClick={() => setIdx((i) => (i + 1) % testimonials.length)}
              className="w-10 h-10 rounded-full bg-white dark:bg-plum-800 border border-cream-300 dark:border-plum-700 text-ink-700 dark:text-cream-200 hover:border-blush-400 hover:text-blush-600 dark:hover:text-blush-300 transition-colors flex items-center justify-center shadow-sm"
              aria-label="Sau"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
