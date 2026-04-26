"use client";

import { useEffect, useState } from "react";

type Props = {
  groups: { id: string; year: string; month: string }[];
};

export function TimelineScrubber({ groups }: Props) {
  const [activeId, setActiveId] = useState(groups[0]?.id);

  useEffect(() => {
    // Check which section is in view
    const observer = new IntersectionObserver(
      (entries) => {
        // Find the topmost intersecting entry
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-20% 0px -70% 0px" }
    );

    for (const g of groups) {
      const el = document.getElementById(g.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [groups]);

  if (groups.length <= 1) return null;

  // Group by year for the Google Photos style layout
  const byYear: { year: string; items: typeof groups }[] = [];
  let currentYear = "";
  for (const g of groups) {
    if (g.year !== currentYear) {
      byYear.push({ year: g.year, items: [g] });
      currentYear = g.year;
    } else {
      byYear[byYear.length - 1].items.push(g);
    }
  }

  return (
    <div className="hidden shrink-0 lg:block lg:w-28 xl:w-32">
      <div className="sticky top-24 flex max-h-[calc(100vh-8rem)] flex-col items-end overflow-y-auto pr-2 pb-10 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {/* Vertical line connecting the dots */}
        <div className="absolute bottom-10 right-[10px] top-6 w-px bg-zinc-200 dark:bg-zinc-800" />
        
        {byYear.map((yearGroup) => (
          <div key={yearGroup.year} className="relative mb-6 flex w-full flex-col items-end">
            <span className="mb-2 pr-1 text-[11px] font-bold text-zinc-400 dark:text-zinc-500">
              {yearGroup.year}
            </span>
            <div className="flex flex-col items-end gap-1.5 w-full">
              {yearGroup.items.map((group) => {
                const isActive = activeId === group.id;
                return (
                  <a
                    key={group.id}
                    href={`#${group.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      const el = document.getElementById(group.id);
                      if (el) {
                        window.scrollTo({ top: el.offsetTop - 80, behavior: "smooth" });
                      }
                    }}
                    className="group relative flex w-full items-center justify-end py-1"
                  >
                    <span
                      className={`mr-4 rounded-md bg-zinc-900 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-white transition-opacity duration-200 dark:bg-white dark:text-zinc-950 ${
                        isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      {group.month} {group.year}
                    </span>
                    <div
                      className={`z-10 rounded-full transition-all duration-200 ${
                        isActive
                          ? "h-2 w-2 bg-sky-500 ring-4 ring-white dark:ring-zinc-900"
                          : "h-1 w-1 bg-zinc-300 mr-[2px] group-hover:scale-150 group-hover:bg-zinc-400 dark:bg-zinc-700 dark:group-hover:bg-zinc-500"
                      }`}
                    />
                  </a>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}