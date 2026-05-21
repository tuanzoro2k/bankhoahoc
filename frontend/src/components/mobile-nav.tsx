"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { List, X, SignIn, GraduationCap, User, Notebook } from "@/components/ui/icon";

const links = [
  { href: "/courses", label: "Khóa học", icon: GraduationCap },
  { href: "/blog", label: "Blog", icon: Notebook },
  { href: "/dashboard", label: "Của tôi", icon: User },
];

export function MobileNav() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        aria-label="Mở menu"
        onClick={() => setOpen(true)}
        className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
      >
        <List size={20} />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 z-50 bg-zinc-950/40 backdrop-blur-sm md:hidden"
              onClick={() => setOpen(false)}
            />
            <motion.aside
              key="panel"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 280, damping: 30 }}
              className="fixed top-0 right-0 z-50 h-full w-80 max-w-[85vw] bg-white p-6 shadow-2xl dark:bg-zinc-950 md:hidden"
            >
              <div className="mb-8 flex items-center justify-between">
                <span className="font-semibold">Menu</span>
                <button
                  type="button"
                  aria-label="Đóng"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <X size={18} />
                </button>
              </div>
              <nav className="flex flex-col gap-1">
                {links.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 rounded-lg px-3 py-3 text-[15px] font-medium hover:bg-zinc-100 dark:hover:bg-zinc-900"
                  >
                    <l.icon size={18} className="text-zinc-500" />
                    {l.label}
                  </Link>
                ))}
              </nav>
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-yellow-400 px-4 py-3 text-[15px] font-semibold text-zinc-950 transition-colors hover:bg-yellow-500"
              >
                <SignIn size={18} weight="bold" />
                Đăng nhập
              </Link>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
