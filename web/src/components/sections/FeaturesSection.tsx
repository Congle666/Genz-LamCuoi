import { motion } from "framer-motion";
import { Sparkles, Wallet, ShieldCheck, Heart, Calendar, Search } from "lucide-react";
import { WatercolorBlob } from "@/components/ui/Decorations";

const features = [
  { icon: Sparkles, title: "Đa dạng phong cách", desc: "Từ vintage cổ điển đến modern boho — tìm gói trang trí hợp gu của bạn.", tone: "blush" as const },
  { icon: Wallet, title: "Ngân sách thông minh", desc: "Theo dõi tổng chi phí real-time. Cảnh báo khi vượt ngân sách. Không lo phát sinh.", tone: "gold" as const },
  { icon: ShieldCheck, title: "Đánh giá minh bạch", desc: "Reviews từ cặp đôi thật. Không fake, không che giấu. Quyết định dễ dàng hơn.", tone: "sage" as const },
  { icon: Heart, title: "Wishlist không giới hạn", desc: "Lưu các dịch vụ yêu thích để xem lại. Chia sẻ với người yêu cùng quyết định.", tone: "blush" as const },
  { icon: Calendar, title: "Kế hoạch chi tiết", desc: "Tạo dự án cưới riêng, set ngày cưới, countdown đến ngày trọng đại.", tone: "gold" as const },
  { icon: Search, title: "Tìm kiếm siêu nhanh", desc: "Filter theo danh mục, giá, phong cách. Tìm gói ưng ý trong vài giây.", tone: "sage" as const },
];

const toneClasses = {
  blush: "bg-blush-100 dark:bg-blush-900/30 text-blush-600 dark:text-blush-300",
  gold: "bg-gold-100 dark:bg-gold-900/30 text-gold-600 dark:text-gold-300",
  sage: "bg-sage-100 dark:bg-sage-900/30 text-sage-600 dark:text-sage-300",
};

export function FeaturesSection() {
  return (
    <section className="relative py-20 md:py-28 bg-cream-100 dark:bg-plum-900 overflow-hidden">
      <WatercolorBlob tone="blush" className="absolute top-0 right-0 w-96 h-96 opacity-50 dark:opacity-20" aria-hidden="true" />
      <WatercolorBlob tone="sage" className="absolute bottom-0 left-0 w-80 h-80 opacity-40 dark:opacity-15" aria-hidden="true" />

      <div className="container-max relative">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <motion.span
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="script text-2xl text-blush-500 dark:text-blush-300"
          >
            ~ Tại sao chọn chúng tôi ~
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="mt-3 text-display-xl font-display font-bold text-ink-900 dark:text-cream-100"
          >
            Mọi thứ bạn cần,
            <br />
            <span className="italic text-blush-gradient">gói gọn</span> một nơi.
          </motion.h2>
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-4 text-ink-600 dark:text-cream-200/80 text-lg"
          >
            Tinh gọn, đầy đủ, và đặc biệt — được thiết kế cho thế hệ GenZ ✿
          </motion.p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              whileHover={{ y: -6 }}
              className="group relative p-7 rounded-3xl bg-white dark:bg-plum-800 border border-cream-200 dark:border-plum-700 shadow-soft hover:shadow-soft-lg transition-all"
            >
              <div className={`w-14 h-14 rounded-2xl ${toneClasses[f.tone]} flex items-center justify-center group-hover:scale-110 group-hover:rotate-6 transition-transform duration-300`}>
                <f.icon className="h-7 w-7" />
              </div>
              <h3 className="mt-5 font-display font-bold text-xl text-ink-900 dark:text-cream-100">{f.title}</h3>
              <p className="mt-2 text-sm text-ink-600 dark:text-cream-200/80 leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
