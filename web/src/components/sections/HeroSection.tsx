import { motion } from "framer-motion";
import { ArrowRight, Heart, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { EucalyptusBranch, Sparkle } from "@/components/ui/Decorations";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-cream-100 dark:bg-plum-900 transition-colors">
      {/* Soft watercolor wash — large, organic */}
      <div
        aria-hidden="true"
        className="absolute -top-40 -left-40 w-[40rem] h-[40rem] rounded-full opacity-60 dark:opacity-25"
        style={{
          background: "radial-gradient(circle at 30% 30%, rgba(216, 163, 172, 0.5), transparent 65%)",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute top-1/2 -right-40 w-[36rem] h-[36rem] rounded-full opacity-50 dark:opacity-20"
        style={{
          background: "radial-gradient(circle at 70% 50%, rgba(184, 148, 114, 0.4), transparent 65%)",
        }}
      />

      {/* Grain texture overlay — chống "plastic" feel */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.08] dark:opacity-[0.12] mix-blend-overlay pointer-events-none"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.6'/%3E%3C/svg%3E\")",
        }}
      />

      {/* Eucalyptus branches — organic floating */}
      <motion.div
        animate={{ rotate: [0, 4, 0], y: [0, -8, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-32 left-4 md:left-12 text-sage-400 opacity-60 -scale-x-100 -rotate-12"
        aria-hidden="true"
      >
        <EucalyptusBranch className="w-24 h-40" />
      </motion.div>
      <motion.div
        animate={{ rotate: [0, -4, 0], y: [0, 8, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-20 right-4 md:right-8 text-sage-400 opacity-50 rotate-12"
        aria-hidden="true"
      >
        <EucalyptusBranch className="w-20 h-32" />
      </motion.div>

      {/* Sparkles scattered */}
      <Sparkle className="absolute top-40 left-1/2 w-3 h-3 text-gold-400 animate-sparkle" aria-hidden="true" />
      <Sparkle className="absolute top-1/3 right-1/3 w-4 h-4 text-blush-400 animate-sparkle" style={{ animationDelay: "1s" }} aria-hidden="true" />
      <Sparkle className="absolute bottom-1/3 left-1/4 w-3 h-3 text-gold-400 animate-sparkle" style={{ animationDelay: "1.5s" }} aria-hidden="true" />

      <div className="container-max relative pt-16 pb-32 md:pt-24 md:pb-40">
        {/* Editorial header — "Vol. 01, Issue 02" */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="flex items-center justify-center gap-4 mb-8 text-xs tracking-[0.3em] uppercase text-ink-600 dark:text-cream-200/70"
        >
          <span className="h-px w-12 bg-ink-300 dark:bg-cream-200/30" />
          <span className="font-display italic">Vol. 01 · Issue 02</span>
          <span className="font-medium">— GenZ Wedding Edit —</span>
          <span className="font-display italic">2025</span>
          <span className="h-px w-12 bg-ink-300 dark:bg-cream-200/30" />
        </motion.div>

        <div className="grid lg:grid-cols-[1.1fr_1fr] gap-8 lg:gap-12 items-center">
          {/* LEFT: Editorial typography */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="relative"
          >
            {/* Hand-drawn arrow + signature */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8, rotate: -10 }}
              animate={{ opacity: 1, scale: 1, rotate: -8 }}
              transition={{ delay: 0.6, duration: 0.5 }}
              className="absolute -top-4 -right-4 md:right-12 hidden md:flex items-center gap-2"
            >
              <svg className="w-16 h-12 text-blush-400" viewBox="0 0 64 48" fill="none">
                <path
                  d="M 5 35 Q 25 5 50 25"
                  stroke="currentColor"
                  strokeWidth="2"
                  fill="none"
                  strokeLinecap="round"
                />
                <path d="M 42 18 L 50 25 L 42 32" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
              </svg>
              <span className="script text-blush-500 text-xl rotate-3">đọc nhé!</span>
            </motion.div>

            {/* Tagline script */}
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.5 }}
              className="script text-3xl text-blush-500 dark:text-blush-300"
            >
              ~ Dear bride-to-be ♡
            </motion.p>

            {/* Hero headline — massive editorial */}
            <h1 className="mt-4 font-display font-bold leading-[1.05]">
              <motion.span
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.7 }}
                className="block text-[3.5rem] md:text-[5rem] lg:text-[5.5rem] tracking-tight text-ink-900 dark:text-cream-100"
              >
                Đám cưới
              </motion.span>
              <motion.span
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.55, duration: 0.7 }}
                className="block italic text-blush-gradient text-[3.5rem] md:text-[5rem] lg:text-[5.5rem] tracking-tight"
                style={{ fontStyle: "italic" }}
              >
                trong mơ.
              </motion.span>
              <motion.span
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.75, duration: 0.6 }}
                className="block script text-4xl md:text-5xl text-gold-500 mt-3 -rotate-2"
              >
                được kể từ đây ✦
              </motion.span>
            </h1>

            {/* Description with underline accent */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.9, duration: 0.5 }}
              className="mt-8 max-w-lg"
            >
              <div className="flex items-start gap-3">
                <span className="block w-1 h-16 bg-gradient-blush rounded-full flex-shrink-0 mt-1" />
                <p className="text-lg text-ink-700 dark:text-cream-100/90 leading-relaxed">
                  Nơi <span className="font-semibold italic">hàng trăm gói trang trí</span> tinh tế gặp gỡ những cặp đôi mơ mộng. Lưu lại{" "}
                  <span className="italic underline decoration-blush-400 decoration-wavy underline-offset-4">moodboard cảm hứng</span>, quản lý ngân sách và biến ngày trọng đại thành{" "}
                  <span className="script text-blush-500 text-xl">câu chuyện riêng của bạn ✿</span>
                </p>
              </div>
            </motion.div>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.05, duration: 0.5 }}
              className="mt-10 flex flex-wrap items-center gap-4"
            >
              <Link to="/services">
                <motion.button
                  whileHover={{ scale: 1.04, y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  className="group inline-flex items-center gap-2 px-8 py-4 rounded-full bg-gradient-blush text-white font-semibold shadow-blush transition-all"
                >
                  Khám phá dịch vụ
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </motion.button>
              </Link>
              <Link to="/register">
                <motion.button
                  whileHover={{ scale: 1.04, y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-transparent text-ink-800 dark:text-cream-100 font-semibold border-2 border-ink-800 dark:border-cream-100 hover:bg-ink-900 dark:hover:bg-cream-100 hover:text-cream-100 dark:hover:text-ink-900 transition-all"
                >
                  <Heart className="h-4 w-4" />
                  Tạo dự án cưới
                </motion.button>
              </Link>
            </motion.div>

            {/* Stats row */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.2, duration: 0.5 }}
              className="mt-12 flex flex-wrap items-center gap-8"
            >
              <div>
                <div className="flex items-center gap-0.5 mb-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star key={i} className="h-4 w-4 fill-gold-400 text-gold-400" />
                  ))}
                </div>
                <p className="script text-blush-500 dark:text-blush-300 text-lg leading-none">~ 4.9/5 từ 500+ couples</p>
              </div>
              <div className="h-12 w-px bg-ink-300 dark:bg-cream-200/30" />
              <div>
                <p className="text-2xl font-display font-bold text-ink-900 dark:text-cream-100">100+</p>
                <p className="text-xs uppercase tracking-wider text-ink-600 dark:text-cream-200/70">gói dịch vụ tinh tuyển</p>
              </div>
            </motion.div>
          </motion.div>

          {/* RIGHT: Editorial photo composition */}
          <HeroVisual />
        </div>
      </div>
    </section>
  );
}

function HeroVisual() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.5, duration: 1, ease: "easeOut" }}
      className="relative h-[480px] md:h-[600px] lg:h-[640px]"
    >
      {/* Main hero image — large editorial portrait */}
      <motion.div
        initial={{ rotate: 2 }}
        animate={{ rotate: [2, 1, 2] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-0 right-0 w-[78%] h-[88%] rounded-[2rem] overflow-hidden shadow-soft-lg"
      >
        <img
          src="https://images.unsplash.com/photo-1519741497674-611481863552?w=900&q=85"
          alt="Wedding decor"
          className="w-full h-full object-cover"
        />
        {/* Editorial overlay caption */}
        <div className="absolute bottom-0 inset-x-0 p-6 bg-gradient-to-t from-ink-900/70 via-ink-900/20 to-transparent">
          <p className="script text-cream-100 text-2xl drop-shadow">~ a fairytale begins</p>
        </div>
      </motion.div>

      {/* Smaller secondary photo — overlap */}
      <motion.div
        initial={{ rotate: -6 }}
        animate={{ rotate: [-6, -8, -6], y: [0, -6, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
        className="absolute bottom-0 left-0 w-[48%] h-[42%] rounded-[1.5rem] overflow-hidden shadow-polaroid border-4 border-cream-100 dark:border-plum-800"
      >
        <img
          src="https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=600&q=85"
          alt="Wedding details"
          className="w-full h-full object-cover"
        />
      </motion.div>

      {/* Sticker-like circular badge — "since 2024" */}
      <motion.div
        animate={{ rotate: [0, 360] }}
        transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
        className="absolute -top-4 -left-6 md:-left-4 w-28 h-28 z-10"
        aria-hidden="true"
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <defs>
            <path id="circle" d="M 50,50 m -38,0 a 38,38 0 1,1 76,0 a 38,38 0 1,1 -76,0" />
          </defs>
          <circle cx="50" cy="50" r="48" fill="#B86A78" />
          <text fill="#FBF6EF" fontSize="9" letterSpacing="2" fontFamily="Inter, sans-serif" fontWeight="600">
            <textPath href="#circle">★ TRUSTED BY 500+ COUPLES ★ SINCE 2024 ★</textPath>
          </text>
        </svg>
        <Heart className="absolute inset-0 m-auto h-7 w-7 fill-cream-100 text-cream-100" />
      </motion.div>

      {/* Handwritten "love story" tag */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 1, duration: 0.6 }}
        className="absolute top-12 -right-2 md:right-4 px-4 py-2 bg-cream-100 dark:bg-plum-800 rounded-md rotate-3 shadow-soft border-2 border-dashed border-blush-300"
      >
        <p className="script text-2xl text-blush-500 dark:text-blush-300 leading-none">love story</p>
        <p className="text-[10px] tracking-widest uppercase text-ink-600 dark:text-cream-200/70 mt-0.5">no. 0492</p>
      </motion.div>

      {/* Floating heart accents */}
      <motion.div
        animate={{ y: [0, -10, 0], rotate: [0, 10, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-20 right-2 md:right-8 text-blush-400"
        aria-hidden="true"
      >
        <Heart className="h-6 w-6 fill-current" />
      </motion.div>
      <motion.div
        animate={{ y: [0, 8, 0], rotate: [0, -10, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        className="absolute top-1/3 -right-2 text-gold-400"
        aria-hidden="true"
      >
        <Sparkle className="h-5 w-5" />
      </motion.div>
    </motion.div>
  );
}
