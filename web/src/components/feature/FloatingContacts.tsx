import { Phone, MessageCircle } from "lucide-react";
import { motion } from "framer-motion";

const PHONE = "0325226244";
const ZALO_LINK = `https://zalo.me/${PHONE}`;
const PHONE_LINK = `tel:${PHONE}`;

interface ContactButton {
  label: string;
  href: string;
  bg: string;
  hoverBg: string;
  icon: React.ReactNode;
  pulse?: boolean;
}

const buttons: ContactButton[] = [
  {
    label: "Chat Zalo",
    href: ZALO_LINK,
    bg: "bg-[#0068FF]",
    hoverBg: "hover:bg-[#0052cc]",
    icon: (
      // Zalo official "logo" - chữ Zalo white trong tròn xanh
      <span className="font-bold text-white text-[14px] tracking-tight">Zalo</span>
    ),
  },
  {
    label: "Gọi ngay",
    href: PHONE_LINK,
    bg: "bg-[#E63946]",
    hoverBg: "hover:bg-[#c1101f]",
    icon: <Phone className="h-5 w-5 text-white fill-white" />,
    pulse: true,
  },
  {
    label: "Tin nhắn",
    href: `sms:${PHONE}`,
    bg: "bg-[#10B981]",
    hoverBg: "hover:bg-[#059669]",
    icon: <MessageCircle className="h-5 w-5 text-white fill-white" />,
  },
];

export function FloatingContacts() {
  return (
    <div className="fixed left-3 md:left-5 bottom-5 z-40 flex flex-col gap-3">
      {buttons.map((btn) => (
        <ContactBubble key={btn.label} {...btn} />
      ))}
    </div>
  );
}

function ContactBubble({ label, href, bg, hoverBg, icon, pulse }: ContactButton) {
  return (
    <motion.a
      href={href}
      target={href.startsWith("http") ? "_blank" : undefined}
      rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
      aria-label={label}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
      className={`group relative w-12 h-12 md:w-14 md:h-14 rounded-full ${bg} ${hoverBg} flex items-center justify-center shadow-lg transition-colors`}
    >
      {/* Pulse ring */}
      {pulse && (
        <>
          <span className={`absolute inset-0 rounded-full ${bg} opacity-50 animate-ping`} />
          <span className={`absolute -inset-1 rounded-full ${bg} opacity-30 animate-pulse`} />
        </>
      )}

      {/* Icon */}
      <span className="relative">{icon}</span>

      {/* Tooltip — hiện khi hover */}
      <span
        className="absolute left-full ml-3 px-3 py-1.5 rounded-lg bg-ink-900 text-white text-xs font-semibold whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity translate-x-1 group-hover:translate-x-0 duration-200 shadow-lg"
        role="tooltip"
      >
        {label}
        <span className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-ink-900" />
      </span>
    </motion.a>
  );
}
