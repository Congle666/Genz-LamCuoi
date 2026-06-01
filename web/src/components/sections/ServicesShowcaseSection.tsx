import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Heart, Star } from "lucide-react";
import { servicesApi } from "@/api/endpoints";
import { formatVND } from "@/lib/format";
import { Spinner } from "@/components/ui/Spinner";

const PLACEHOLDER =
  "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D'http%3A//www.w3.org/2000/svg'%20viewBox%3D'0%200%20400%20400'%3E%3Crect%20fill%3D'%23FFF8F3'%20width%3D'400'%20height%3D'400'/%3E%3Ctext%20x%3D'200'%20y%3D'200'%20text-anchor%3D'middle'%20fill%3D'%23E66B7C'%20font-family%3D'Georgia'%20font-size%3D'24'%20font-style%3D'italic'%20dy%3D'.3em'%3EGenZ%20l%C3%A0m%20c%C6%B0%E1%BB%9Bi%3C/text%3E%3C/svg%3E";

export function ServicesShowcaseSection() {
  const { data, isLoading } = useQuery({
    queryKey: ["services", "showcase"],
    queryFn: () => servicesApi.list({ page: 1, limit: 8, sort: "newest" }),
    staleTime: 5 * 60 * 1000,
  });

  return (
    <section className="relative py-20 md:py-28 bg-cream-100 dark:bg-plum-900 overflow-hidden transition-colors">
      <div className="container-max">
        <div className="flex items-end justify-between flex-wrap gap-4 mb-12">
          <div>
            <motion.span
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="script text-2xl text-blush-500 dark:text-blush-300"
            >
              ~ Khoảnh khắc trong mơ ~
            </motion.span>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="mt-3 text-display-xl font-display font-bold text-ink-900 dark:text-cream-100"
            >
              Dịch vụ <span className="italic text-blush-gradient">được yêu thích</span>
              <br />
              nhất tháng này ✿
            </motion.h2>
          </div>
          <Link to="/services" className="hidden sm:inline-flex items-center gap-1 text-sm font-semibold text-ink-700 dark:text-ink-300 hover:text-blush-600 dark:hover:text-blush-300 transition-colors">
            Xem tất cả <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {isLoading ? (
          <div className="py-20 flex justify-center"><Spinner className="h-8 w-8" /></div>
        ) : !data || data.data.length === 0 ? (
          <p className="text-center text-ink-500 py-12">Chưa có dịch vụ nào.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {data.data.slice(0, 4).map((s, i) => (
              <motion.div
                key={s.id}
                initial={{ opacity: 0, y: 30, rotate: i % 2 === 0 ? -1 : 1 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                whileHover={{ y: -8, rotate: i % 2 === 0 ? -2 : 2 }}
              >
                <Link to={`/services/${s.id}`} className="group block bg-white dark:bg-plum-800 p-3 pb-8 rounded-md shadow-soft hover:shadow-soft-lg transition-shadow">
                  {/* Polaroid photo */}
                  <div className="relative aspect-square rounded-sm overflow-hidden bg-cream-200 dark:bg-plum-700">
                    <img
                      src={s.image_url || PLACEHOLDER}
                      alt={s.name}
                      loading="lazy"
                      onError={(e) => ((e.currentTarget as HTMLImageElement).src = PLACEHOLDER)}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                    <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-white/90 dark:bg-plum-900/90 backdrop-blur-sm text-[10px] font-semibold text-blush-600 dark:text-blush-300">
                      {s.category}
                    </div>
                    <button
                      onClick={(e) => e.preventDefault()}
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 dark:bg-plum-900/90 flex items-center justify-center"
                      aria-label="Yêu thích"
                    >
                      <Heart className="h-3.5 w-3.5 text-blush-500" />
                    </button>
                  </div>

                  {/* Polaroid caption */}
                  <div className="mt-3 px-1">
                    <p className="script text-blush-500 dark:text-blush-300 text-lg leading-none">~ wedding pick</p>
                    <h3 className="mt-1 font-display font-bold text-base text-ink-900 dark:text-cream-100 line-clamp-1 group-hover:text-blush-600 dark:group-hover:text-blush-300 transition-colors">
                      {s.name}
                    </h3>
                    <div className="mt-1 flex items-center justify-between text-xs">
                      <span className="font-bold text-gold-600 dark:text-gold-300">{formatVND(s.price)}</span>
                      <div className="flex items-center gap-0.5">
                        <Star className="h-3 w-3 fill-gold-400 text-gold-400" />
                        <span className="text-ink-600 dark:text-cream-200/80">4.{8 + (s.id % 2)}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}

        <div className="text-center mt-10 sm:hidden">
          <Link to="/services" className="text-sm font-semibold text-blush-600 dark:text-blush-300 inline-flex items-center gap-1">
            Xem tất cả <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
