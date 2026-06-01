import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Mail } from "lucide-react";
import { FloralCorner } from "@/components/ui/Decorations";

const faqs = [
  { q: "GenZ Làm Cưới có miễn phí không?", a: "Hoàn toàn miễn phí cho người dùng! Bạn có thể tạo tài khoản, lưu dịch vụ yêu thích, tạo dự án cưới và quản lý ngân sách mà không tốn 1 đồng. Chỉ trả tiền cho nhà cung cấp khi bạn quyết định booking." },
  { q: "Làm sao để biết nhà cung cấp uy tín?", a: "Mỗi dịch vụ đều có đánh giá thật từ các cặp đôi đã sử dụng. Hệ thống không cho phép review fake — chỉ user đã booking mới đánh giá được. Bạn cũng có thể xem portfolio, ảnh dự án cũ trước khi quyết định." },
  { q: "Tôi có thể chỉnh sửa dự án bao nhiêu lần?", a: "Không giới hạn! Bạn có thể thêm/xoá dịch vụ, đổi ngày cưới, cập nhật ngân sách bất cứ lúc nào. Mọi thay đổi đều được lưu tự động và tổng chi phí tính lại real-time." },
  { q: "Có hỗ trợ ở các tỉnh ngoài Hà Nội/TP.HCM không?", a: "Hiện tại nền tảng có nhà cung cấp ở 15+ tỉnh thành lớn: Hà Nội, TP.HCM, Đà Nẵng, Hải Phòng, Cần Thơ, Nha Trang, Hạ Long... Đang mở rộng thêm mỗi tháng." },
  { q: "Có bảo hành nếu trang trí bị lỗi không?", a: "Mọi nhà cung cấp trên nền tảng đều cam kết bảo hành setup trong ngày cưới. Nếu có vấn đề, team support của GenZ Làm Cưới sẽ hỗ trợ giải quyết trong 24h." },
  { q: "Làm sao để tôi đặt một gói dịch vụ?", a: "Đơn giản: (1) Tìm dịch vụ ưng ý, (2) Thêm vào dự án cưới, (3) Liên hệ nhà cung cấp qua Zalo/Phone hiển thị trên trang. Nhà cung cấp sẽ tư vấn chi tiết và chốt lịch với bạn." },
];

export function FAQSection() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section className="relative py-20 md:py-28 bg-cream-100 dark:bg-plum-900 overflow-hidden transition-colors">
      <FloralCorner className="absolute top-0 left-0 w-40 h-40 text-blush-300 opacity-40 dark:opacity-20" aria-hidden="true" />
      <FloralCorner className="absolute bottom-0 right-0 w-40 h-40 text-sage-300 opacity-40 dark:opacity-20 -scale-100" aria-hidden="true" />

      <div className="container-max relative">
        <div className="grid lg:grid-cols-[1fr_1.4fr] gap-12">
          <div>
            <motion.span
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="script text-2xl text-blush-500 dark:text-blush-300"
            >
              ~ FAQ ~
            </motion.span>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="mt-3 text-display-xl font-display font-bold text-ink-900 dark:text-cream-100"
            >
              Câu hỏi
              <br />
              <span className="italic text-blush-gradient">thường gặp ✿</span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="mt-4 text-ink-600 dark:text-cream-200/80"
            >
              Vẫn có thắc mắc? Đừng ngại nhắn tin cho team support — chúng tôi luôn sẵn lòng.
            </motion.p>
            <motion.a
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              href="mailto:hello@genz-lamcuoi.vn"
              className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-blush text-white text-sm font-semibold shadow-blush hover:opacity-90 transition-opacity"
            >
              <Mail className="h-4 w-4" />
              Liên hệ ngay
            </motion.a>
          </div>

          <div className="space-y-3">
            {faqs.map((item, i) => {
              const isOpen = open === i;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: "-30px" }}
                  transition={{ duration: 0.4, delay: i * 0.05 }}
                  className={`rounded-3xl border transition-all ${
                    isOpen
                      ? "border-blush-300 dark:border-blush-500/50 bg-blush-50 dark:bg-blush-900/20 shadow-soft"
                      : "border-cream-200 dark:border-plum-700 bg-white dark:bg-plum-800 hover:border-blush-200 dark:hover:border-plum-600"
                  }`}
                >
                  <button onClick={() => setOpen(isOpen ? null : i)} className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left">
                    <span className="font-display font-bold text-ink-900 dark:text-cream-100">{item.q}</span>
                    <motion.span
                      animate={{ rotate: isOpen ? 45 : 0 }}
                      transition={{ duration: 0.25 }}
                      className={`flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                        isOpen ? "bg-gradient-blush text-white" : "bg-cream-200 dark:bg-plum-700 text-ink-700 dark:text-cream-200"
                      }`}
                    >
                      <Plus className="h-4 w-4" />
                    </motion.span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: "easeOut" }}
                        className="overflow-hidden"
                      >
                        <p className="px-6 pb-5 text-ink-600 dark:text-ink-300 leading-relaxed">{item.a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
