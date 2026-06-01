import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Heart } from "lucide-react";
import { FloralCorner, Sparkle } from "@/components/ui/Decorations";

export function CTASection() {
  return (
    <section className="relative py-20 md:py-28 bg-cream-100 dark:bg-plum-900 transition-colors">
      <div className="container-max">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="relative rounded-[2.5rem] overflow-hidden p-10 md:p-20 text-center bg-gradient-blush text-white"
        >
          {/* Floral corners */}
          <FloralCorner className="absolute top-0 left-0 w-40 h-40 text-white opacity-30" aria-hidden="true" />
          <FloralCorner className="absolute bottom-0 right-0 w-40 h-40 text-white opacity-30 -scale-100" aria-hidden="true" />

          {/* Sparkles */}
          <Sparkle className="absolute top-12 right-16 w-6 h-6 text-white/60 animate-sparkle" />
          <Sparkle className="absolute bottom-16 left-20 w-5 h-5 text-white/60 animate-sparkle" style={{ animationDelay: "0.8s" }} />
          <Heart className="absolute top-1/2 left-12 h-8 w-8 fill-white/30 text-white/30 animate-float" aria-hidden="true" />

          <div className="relative">
            <motion.span
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="script text-3xl text-white/90"
            >
              ~ Sẵn sàng bắt đầu? ~
            </motion.span>

            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.15 }}
              className="mt-4 text-display-2xl font-display font-bold leading-tight"
            >
              Ngày trọng đại của bạn
              <br />
              <span className="italic">xứng đáng điều tốt nhất.</span>
            </motion.h2>

            <motion.p
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              className="mt-6 text-lg md:text-xl text-white/90 max-w-2xl mx-auto"
            >
              Đăng ký miễn phí trong 30 giây. Khám phá 100+ dịch vụ, tạo dự án cưới và quản lý ngân sách thông minh.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.45 }}
              className="mt-10 flex flex-wrap items-center justify-center gap-4"
            >
              <Link to="/register">
                <motion.button
                  whileHover={{ scale: 1.05, y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  className="group inline-flex items-center gap-2 px-8 py-4 rounded-full bg-white text-blush-600 font-bold shadow-2xl transition-shadow"
                >
                  Bắt đầu miễn phí
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </motion.button>
              </Link>
              <Link to="/services">
                <motion.button
                  whileHover={{ scale: 1.05, y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-white/15 backdrop-blur-sm border border-white/30 text-white font-bold hover:bg-white/25 transition-colors"
                >
                  <Heart className="h-4 w-4 fill-white" />
                  Xem dịch vụ
                </motion.button>
              </Link>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.6 }}
              className="mt-6 script text-xl text-white/80"
            >
              ✿ Miễn phí mãi mãi · Không cần thẻ tín dụng ✿
            </motion.p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
