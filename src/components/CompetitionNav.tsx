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
  ...PILLAR_ORDER.map((pillar: Pillar) => ({
    href: `/pillars/${pillar}`,
    label: PILLAR_LABELS[pillar],
  })),
  { href: "/groups", label: "Active Groups" },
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
      className="competition-nav mt-8 max-w-full"
      onMouseLeave={() => setActiveIndex(null)}
    >
      <div className="competition-nav__track">
        {HOME_ACTIONS.map((action, index) => {
          const isActive = activeIndex === index;
          return (
            <span key={action.href} className="competition-nav__item">
              {index > 0 && (
                <span className="competition-nav__divider" aria-hidden="true" />
              )}
              <Link
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                href={action.href}
                className={`competition-nav__link${isActive ? " is-active" : ""}`}
                onMouseEnter={() => setActiveIndex(index)}
                onFocus={() => setActiveIndex(index)}
                onBlur={() => {
                  // Clear only if focus leaves the nav entirely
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
            </span>
          );
        })}
        <span
          className={`competition-nav__underline${underline.visible ? " is-visible" : ""}`}
          style={{
            transform: `translateX(${underline.left}px)`,
            width: underline.width,
          }}
          aria-hidden="true"
        />
      </div>
    </nav>
  );
}
