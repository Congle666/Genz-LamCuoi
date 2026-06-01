import { useEffect, useRef, useState } from "react";
import { motion, useInView, animate } from "framer-motion";
import { Heart, Sparkles, Star, Users } from "lucide-react";
import { WatercolorBlob } from "@/components/ui/Decorations";

const stats = [
  { icon: Users, value: 500, suffix: "+", label: "Cặp đôi tin yêu", tone: "blush" as const },
  { icon: Sparkles, value: 100, suffix: "+", label: "Gói dịch vụ", tone: "gold" as const },
  { icon: Star, value: 4.9, suffix: "/5", label: "Đánh giá", decimals: 1, tone: "gold" as const },
  { icon: Heart, value: 98, suffix: "%", label: "Khách quay lại", tone: "blush" as const },
];

const toneClasses = {
  blush: "bg-blush-100 dark:bg-blush-900/30 text-blush-600 dark:text-blush-300",
  gold: "bg-gold-100 dark:bg-gold-900/30 text-gold-600 dark:text-gold-300",
};

function Counter({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-50px" });
  const [display, setDisplay] = useState("0");

  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, value, {
      duration: 2.2,
      ease: "easeOut",
      onUpdate(v) {
        setDisplay(v.toFixed(decimals));
      },
    });
    return () => controls.stop();
  }, [inView, value, decimals]);

  return <span ref={ref}>{display}</span>;
}

export function StatsSection() {
  return (
    <section className="relative py-20 md:py-24 bg-gradient-romance dark:bg-gradient-romance-dark overflow-hidden transition-colors">
      <WatercolorBlob tone="blush" className="absolute -top-20 left-1/4 w-72 h-72 opacity-60 dark:opacity-30" aria-hidden="true" />
      <WatercolorBlob tone="sage" className="absolute -bottom-20 right-1/4 w-72 h-72 opacity-50 dark:opacity-25" aria-hidden="true" />

      <div className="container-max relative">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <motion.span
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="script text-2xl text-blush-500 dark:text-blush-300"
          >
            ~ Con số nói lên tất cả ~
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="mt-3 text-display-xl font-display font-bold text-ink-900 dark:text-cream-100"
          >
            <span className="italic text-blush-gradient">Tin yêu</span> từ cộng đồng
          </motion.h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {stats.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="text-center p-6 rounded-3xl bg-white/80 dark:bg-plum-800/80 backdrop-blur-sm border border-cream-200 dark:border-plum-700 hover:bg-white dark:hover:bg-plum-800 transition-colors shadow-soft"
            >
              <div className={`inline-flex w-14 h-14 rounded-2xl ${toneClasses[s.tone]} items-center justify-center mb-4`}>
                <s.icon className="h-7 w-7" />
              </div>
              <p className="text-4xl md:text-5xl font-display font-bold text-ink-900 dark:text-cream-100">
                <Counter value={s.value} decimals={s.decimals ?? 0} />
                <span className="text-blush-gradient">{s.suffix}</span>
              </p>
              <p className="mt-2 text-sm text-ink-600 dark:text-cream-200/80">{s.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
