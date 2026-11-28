"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { PILLAR_ORDER } from "@/lib/scoring";
import { PILLAR_LABELS, type Pillar } from "@/lib/types";

const HOME_ACTIONS: { href: string; label: string }[] = [
  { href: "/groups", label: "Active Groups" },
  ...PILLAR_ORDER.map((pillar: Pillar) => ({
    href: `/pillars/${pillar}`,
    label: PILLAR_LABELS[pillar],
  })),
];

type Underline = { left: number; width: number; visible: boolean };

export default function CompetitionNav() {
  const navRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [underline, setUnderline] = useState<Underline>({
    left: 0,
    width: 0,
    visible: false,
  });

  const updateUnderline = useCallback((index: number | null) => {
    const nav = navRef.current;
    const item = index == null ? null : itemRefs.current[index];
    if (!nav || !item) {
      setUnderline((prev) => ({ ...prev, visible: false }));
      return;
    }
    const navBox = nav.getBoundingClientRect();
    const itemBox = item.getBoundingClientRect();
    setUnderline({
      left: itemBox.left - navBox.left + nav.scrollLeft,
      width: itemBox.width,
      visible: true,
    });
  }, []);

  useLayoutEffect(() => {
    updateUnderline(activeIndex);
  }, [activeIndex, updateUnderline]);

  useEffect(() => {
    const onResize = () => updateUnderline(activeIndex);
    window.addEventListener("resize", onResize);
    const nav = navRef.current;
    nav?.addEventListener("scroll", onResize, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
      nav?.removeEventListener("scroll", onResize);
    };
  }, [activeIndex, updateUnderline]);

  return (
    <nav
      ref={navRef}
      aria-label="Competition pillars"
      className="relative mt-10 w-full max-w-full overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      onMouseLeave={() => setActiveIndex(null)}
    >
      <div className="relative mx-auto flex w-max min-w-full items-center justify-center gap-0 px-1 pb-3 pt-1">
        {HOME_ACTIONS.map((action, index) => {
          const isActive = activeIndex === index;
          return (
            <div key={action.href} className="flex items-center">
              {index > 0 && (
                <span
                  aria-hidden="true"
                  className="mx-6 h-4 w-px shrink-0 bg-[#002d72]/15 sm:mx-10 lg:mx-12"
                />
              )}
              <Link
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                href={action.href}
                className={`relative whitespace-nowrap px-1 py-0.5 text-lg tracking-[0.01em] no-underline transition-[color,font-weight] duration-200 ease-out focus-visible:rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0046aa]/50 motion-reduce:transition-none sm:text-xl ${
                  isActive
                    ? "font-semibold text-[#0046aa]"
                    : "font-medium text-[#002d72] hover:font-semibold hover:text-[#0046aa]"
                }`}
                onMouseEnter={() => setActiveIndex(index)}
                onFocus={() => setActiveIndex(index)}
                onBlur={() => {
                  requestAnimationFrame(() => {
                    const nav = navRef.current;
                    if (!nav?.contains(document.activeElement)) {
                      setActiveIndex(null);
                    }
                  });
                }}
              >
                {action.label}
              </Link>
            </div>
          );
        })}

        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-[#0046aa] motion-reduce:transition-none ${
            underline.visible ? "opacity-100" : "opacity-0"
          }`}
          style={{
            width: underline.width,
            transform: `translateX(${underline.left}px)`,
            transition:
              "transform 220ms cubic-bezier(0.4, 0, 0.2, 1), width 220ms cubic-bezier(0.4, 0, 0.2, 1), opacity 180ms ease-out",
          }}
        />
      </div>
    </nav>
  );
}
