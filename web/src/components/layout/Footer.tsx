import { Link } from "react-router-dom";
import { Heart, Mail, Phone, ArrowRight } from "lucide-react";
import { Logo } from "@/components/ui/Logo";

export function Footer() {
  return (
    <footer className="relative bg-plum-950 text-ink-300 overflow-hidden">
      <div aria-hidden="true" className="absolute -top-32 left-1/4 w-96 h-96 rounded-full bg-accent-500/10 blur-3xl" />
      <div aria-hidden="true" className="absolute -bottom-32 right-1/4 w-96 h-96 rounded-full bg-accent-500/5 blur-3xl" />

      <div className="container-max relative pt-16 pb-8">
        <div className="rounded-3xl bg-plum-900/70 border border-white/10 p-8 md:p-10 mb-16">
          <div className="grid md:grid-cols-[1.2fr_1fr] gap-6 items-center">
            <div>
              <h3 className="text-2xl md:text-3xl font-display font-bold text-white">
                Đăng ký nhận <span className="text-blush-gradient">cảm hứng cưới</span>
              </h3>
              <p className="mt-2 text-ink-400 text-sm">
                Mỗi tuần 1 email — tips trang trí, ưu đãi từ nhà cung cấp, real wedding stories. Không spam.
              </p>
            </div>
            <form onSubmit={(e) => e.preventDefault()} className="flex items-stretch gap-2 bg-plum-950/60 border border-white/10 rounded-full p-1.5">
              <input
                type="email"
                placeholder="your@email.com"
                className="flex-1 bg-transparent px-4 text-sm text-white placeholder-ink-500 focus:outline-none min-w-0"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full bg-gradient-blush text-white text-sm font-semibold shadow-blush hover:opacity-90 transition-opacity flex-shrink-0"
              >
                Đăng ký
              </button>
            </form>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
          <div className="col-span-2 md:col-span-1">
            <Link to="/" className="inline-block mb-4">
              <Logo showTagline className="[&_p]:text-white" />
            </Link>
            <p className="text-sm text-ink-400 leading-relaxed">
              Modern love story platform — kết nối các cặp đôi GenZ với những dịch vụ trang trí cưới đỉnh nhất Việt Nam.
            </p>
          </div>

          <div>
            <h4 className="font-display font-bold text-white text-sm uppercase tracking-wide mb-4">Khám phá</h4>
            <ul className="space-y-2.5 text-sm">
              {[{ label: "Trang chủ", to: "/" }, { label: "Dịch vụ", to: "/services" }, { label: "Dự án cưới", to: "/projects" }, { label: "Yêu thích", to: "/favorites" }].map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="group inline-flex items-center gap-1 text-ink-400 hover:text-white transition-colors">
                    <span className="relative">
                      {l.label}
                      <span className="absolute -bottom-0.5 left-0 w-0 h-px bg-accent-500 group-hover:w-full transition-all duration-300" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-display font-bold text-white text-sm uppercase tracking-wide mb-4">Hỗ trợ</h4>
            <ul className="space-y-2.5 text-sm">
              {[{ label: "Đăng ký", to: "/register" }, { label: "Đăng nhập", to: "/login" }, { label: "FAQ", to: "/#faq" }].map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-ink-400 hover:text-white transition-colors">{l.label}</Link>
                </li>
              ))}
              <li>
                <a href="mailto:hello@genz-lamcuoi.vn" className="text-ink-400 hover:text-white transition-colors">Liên hệ tư vấn</a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-bold text-white text-sm uppercase tracking-wide mb-4">Kết nối</h4>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-center gap-2 text-ink-400">
                <Phone className="h-4 w-4 text-accent-400" /> 0901 234 567
              </li>
              <li className="flex items-center gap-2 text-ink-400">
                <Mail className="h-4 w-4 text-accent-400" /> hello@genz-lamcuoi.vn
              </li>
            </ul>
            <div className="flex items-center gap-2 mt-4">
              {["FB", "IG", "Zalo", "TikTok"].map((s) => (
                <a
                  key={s}
                  href="#"
                  aria-label={s}
                  className="w-9 h-9 rounded-full glass hover:bg-gradient-blush hover:scale-110 transition-all flex items-center justify-center text-xs font-bold text-white"
                >
                  {s.charAt(0)}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ink-500">
          <p>
            © {new Date().getFullYear()} GenZ Làm Cưới ·{" "}
            <span className="inline-flex items-center gap-1">
              Made with <Heart className="h-3 w-3 fill-accent-500 text-accent-500" /> in Vietnam
            </span>
          </p>
          <p className="flex items-center gap-3">
            <span>Go Gin · React · Vite · TypeScript</span>
            <ArrowRight className="h-3 w-3" />
            <Link to="/" className="hover:text-white transition-colors">Quay lên đầu</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
