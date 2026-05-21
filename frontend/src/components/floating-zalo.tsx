"use client";

import { motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import { ChatCircleDots, Phone, MessengerLogo } from "@/components/ui/icon";

// TODO: thay bằng số/handle thật của user
const PHONE = "0899666898";
const ZALO_PHONE = PHONE;
// TODO: thay 'your-page' bằng username/ID của Facebook Page
const MESSENGER_URL = "https://m.me/your-page";

type Contact = {
  key: string;
  href: string;
  label: string;
  Icon: typeof ChatCircleDots;
  bg: string;
  shadow: string;
  glow: string;
  text: string;
  external: boolean;
};

const CONTACTS: Contact[] = [
  {
    key: "phone",
    href: `tel:${PHONE}`,
    label: "Gọi điện",
    Icon: Phone,
    bg: "bg-emerald-500",
    shadow:
      "shadow-[0_8px_24px_-4px_rgba(16,185,129,0.55)] hover:shadow-[0_12px_32px_-4px_rgba(16,185,129,0.65)]",
    glow: "bg-emerald-500",
    text: "text-white",
    external: false,
  },
  {
    key: "messenger",
    href: MESSENGER_URL,
    label: "Chat Messenger",
    Icon: MessengerLogo,
    bg: "bg-[#0084FF]",
    shadow:
      "shadow-[0_8px_24px_-4px_rgba(0,132,255,0.55)] hover:shadow-[0_12px_32px_-4px_rgba(0,132,255,0.65)]",
    glow: "bg-[#0084FF]",
    text: "text-white",
    external: true,
  },
  {
    key: "zalo",
    href: `https://zalo.me/${ZALO_PHONE}`,
    label: "Chat Zalo",
    Icon: ChatCircleDots,
    bg: "bg-yellow-400",
    shadow:
      "shadow-[0_8px_24px_-4px_rgba(234,179,8,0.55)] hover:shadow-[0_12px_32px_-4px_rgba(234,179,8,0.65)]",
    glow: "bg-yellow-400",
    text: "text-zinc-950",
    external: true,
  },
];

export function FloatingZalo() {
  const pathname = usePathname();
  const reduced = useReducedMotion();

  // Ẩn ở admin và trang học (tránh che video)
  if (pathname.startsWith("/admin") || pathname.startsWith("/learn/")) {
    return null;
  }

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-center gap-3 sm:bottom-8 sm:right-8">
      {CONTACTS.map((c, i) => (
        <motion.a
          key={c.key}
          href={c.href}
          target={c.external ? "_blank" : undefined}
          rel={c.external ? "noopener noreferrer" : undefined}
          aria-label={c.label}
          className={`group relative inline-flex h-14 w-14 items-center justify-center rounded-full transition-shadow ${c.bg} ${c.text} ${c.shadow}`}
          animate={
            reduced
              ? undefined
              : {
                  scale: [1, 1.06, 1],
                }
          }
          transition={{
            duration: 2.4,
            repeat: Infinity,
            ease: "easeInOut",
            delay: i * 0.4,
          }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.94 }}
        >
          <c.Icon size={26} weight="fill" />
          <span
            aria-hidden
            className={`absolute inset-0 -z-10 rounded-full opacity-50 blur-md ${c.glow}`}
          />
          <span className="pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-lg bg-zinc-950 px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 sm:inline-block">
            {c.label}
          </span>
        </motion.a>
      ))}
    </div>
  );
}
