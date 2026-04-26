"use client";

import { useRouter } from "next/navigation";
import { useTransition, useState } from "react";
import { format, isBefore, isValid } from "date-fns";
import { buildHomeHref } from "@/lib/build-app-query";
import { BLOG_SOURCES } from "@/data/sources";
import { TOPIC_ORDER, getTopicLabel } from "@/data/topics";
import type { TopicId } from "@/types/aggregator";
import type { DateRangeState } from "@/lib/date-range";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";

import { Check, ChevronsUpDown, Calendar as CalendarIcon, X, Loader2, ListFilter } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  activeTopic: TopicId | "all";
  rangeState: DateRangeState;
  activeSources: string[];
};

export function FilterBar({ activeTopic, rangeState, activeSources }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const isAllSources = activeSources.length === 0;
  const isNoneSources = activeSources.length === 1 && activeSources[0] === "none";
  const displaySourceCount = isNoneSources ? 0 : activeSources.length;

  //
  // Topic
  //
  const [openTopic, setOpenTopic] = useState(false);
  const setTopic = (id: TopicId | "all") => {
    if (id === activeTopic) return;
    startTransition(() => {
      router.push(buildHomeHref({ topic: id, range: rangeState, sources: activeSources }), { scroll: false });
    });
  };

  //
  // Companies
  //
  const [openSources, setOpenSources] = useState(false);

  const toggleSource = (id: string) => {
    let nextSources = [...activeSources];
    if (isAllSources) {
      nextSources = BLOG_SOURCES.filter((s) => s.id !== id).map((s) => s.id);
    } else {
      if (nextSources.includes(id)) {
        nextSources = nextSources.filter((s) => s !== id);
      } else {
        // if currently "none" is the only thing, remove it
        nextSources = nextSources.filter((s) => s !== "none");
        nextSources.push(id);
      }
    }
    if (nextSources.length === BLOG_SOURCES.length || nextSources.length === 0) {
      nextSources = [];
    }
    startTransition(() => {
      router.push(buildHomeHref({ topic: activeTopic, range: rangeState, sources: nextSources }), { scroll: false });
    });
  };

  const setAllSources = () => {
    startTransition(() => {
      router.push(buildHomeHref({ topic: activeTopic, range: rangeState, sources: [] }), { scroll: false });
    });
  };

  const clearAllSources = () => {
    // If we literally mean clear all (no feeds), we could set to a bogus ID or require at least one.
    // For UX, "Clear all" usually means nothing selected, but the app default is "everything selected when empty".
    // Wait, let's make it so if we click "Clear all" it unchecks everything (so nothing is selected = we can just select 1).
    // Actually, if nothing is selected, the app shows "All".
    // We could pass an invalid source like `none` to literally clear everything, 
    // or we just let them uncheck everything and it resets to "All" (which is fine).
    startTransition(() => {
      // Just pick a non-existent source so nothing renders, forcing them to pick one, or just revert to All.
      // Reverting to All is safer.
      router.push(buildHomeHref({ topic: activeTopic, range: rangeState, sources: [] }), { scroll: false });
    });
  };

  //
  // Dates
  //
  const [openDate, setOpenDate] = useState(false);
  
  const setRange = (id: string) => {
    if (id === rangeState.id) return;
    startTransition(() => {
      router.push(buildHomeHref({ topic: activeTopic, range: { id } as any, sources: activeSources }), { scroll: false });
    });
    setOpenDate(false);
  };

  const handleCustomDateSelect = (from?: Date, to?: Date) => {
    if (!from || !to) return;
    if (isBefore(to, from)) return;
    
    const fStr = format(from, "yyyy-MM-dd");
    const tStr = format(to, "yyyy-MM-dd");
    
    startTransition(() => {
      router.push(buildHomeHref({ topic: activeTopic, range: { id: "custom", from: fStr, to: tStr }, sources: activeSources }), { scroll: false });
    });
  };

  let dateLabel = "Last 30 days";
  if (rangeState.id === "60d") dateLabel = "Last 2 months";
  if (rangeState.id === "90d") dateLabel = "Last 3 months";
  if (rangeState.id === "all") dateLabel = "All time";
  if (rangeState.id === "custom") {
    try {
      const fDate = new Date(rangeState.from);
      const tDate = new Date(rangeState.to);
      if (isValid(fDate) && isValid(tDate)) {
        dateLabel = `${format(fDate, "MMM d, yyyy")} - ${format(tDate, "MMM d, yyyy")}`;
      }
    } catch {}
  }

  // Parse custom dates for Calendar
  let initialRange: { from: Date | undefined; to?: Date } | undefined = undefined;
  if (rangeState.id === "custom") {
    const f = new Date(rangeState.from);
    const t = new Date(rangeState.to);
    if (isValid(f) && isValid(t)) {
      initialRange = { from: f, to: t };
    }
  }

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-center">
      <div className="flex flex-1 flex-wrap items-center gap-3">
        <div className="flex items-center text-sm font-medium text-zinc-500 dark:text-zinc-400 mr-2">
          <ListFilter className="mr-2 h-4 w-4" />
          Filter:
        </div>

        {/* Date Dropdown (Calendar) */}
        <Popover open={openDate} onOpenChange={setOpenDate}>
          <PopoverTrigger
            render={
              <Button
                variant="outline"
                size="sm"
                className="h-9 border-dashed font-medium text-zinc-700 dark:text-zinc-300"
              />
            }
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {dateLabel}
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <div className="flex flex-col sm:flex-row">
              <div className="flex flex-col border-r border-zinc-200 dark:border-zinc-800 p-2 gap-1 min-w-[140px]">
                <Button variant="ghost" size="sm" className="justify-start font-normal" onClick={() => setRange("30d")}>Last 30 days</Button>
                <Button variant="ghost" size="sm" className="justify-start font-normal" onClick={() => setRange("60d")}>Last 2 months</Button>
                <Button variant="ghost" size="sm" className="justify-start font-normal" onClick={() => setRange("90d")}>Last 3 months</Button>
                <Button variant="ghost" size="sm" className="justify-start font-normal" onClick={() => setRange("all")}>All time</Button>
              </div>
              <div className="p-3">
                <Calendar
                  mode="range"
                  defaultMonth={initialRange?.from}
                  selected={initialRange}
                  onSelect={(r) => {
                    if (r?.from && r?.to) {
                      handleCustomDateSelect(r.from, r.to);
                    } else if (r?.from) {
                      // Optional: handle partial selection
                    }
                  }}
                  numberOfMonths={2}
                  className="rounded-md"
                />
              </div>
            </div>
          </PopoverContent>
        </Popover>

        {/* Company Dropdown (Multi-Select Command) */}
        <Popover open={openSources} onOpenChange={setOpenSources}>
          <PopoverTrigger
            render={
              <Button variant="outline" size="sm" className="h-9 border-dashed font-medium text-zinc-700 dark:text-zinc-300" />
            }
          >
            <span className="mr-2">Company</span>
            {isAllSources ? (
              <Badge variant="secondary" className="rounded-sm px-1 text-xs font-normal">
                All
              </Badge>
            ) : (
              <>
                <Badge variant="secondary" className="rounded-sm px-1 text-xs font-normal">
                  {displaySourceCount} selected
                </Badge>
              </>
            )}
          </PopoverTrigger>
          <PopoverContent className="w-[300px] p-0" align="start">
            <Command>
              <CommandInput placeholder="Search companies..." />
              <CommandList>
                <CommandEmpty>No companies found.</CommandEmpty>
                <CommandGroup>
                  <CommandItem
                    value="select-all"
                    onSelect={setAllSources}
                    className="cursor-pointer justify-center text-center font-medium"
                  >
                    Select All
                  </CommandItem>
                  <CommandItem
                    value="clear-all"
                    onSelect={() => {
                    // Quick "Clear all" by selecting just the first one or an empty array
                    startTransition(() => {
                      router.push(buildHomeHref({ topic: activeTopic, range: rangeState, sources: ["none"] }), { scroll: false });
                    });
                  }} className="cursor-pointer justify-center text-center font-medium text-red-500 data-[selected=true]:text-red-600 dark:text-red-400 dark:data-[selected=true]:text-red-300">
                    Clear All
                  </CommandItem>
                </CommandGroup>
                <div className="h-px bg-zinc-200 dark:bg-zinc-800" />
                <CommandGroup heading="Sources">
                  {BLOG_SOURCES.map((source) => {
                    const isSelected = isAllSources || activeSources.includes(source.id);
                    return (
                      <CommandItem
                        key={source.id}
                        value={source.name}
                        onSelect={() => toggleSource(source.id)}
                        className="cursor-pointer"
                      >
                        <div
                          className={cn(
                            "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-zinc-900 dark:border-white",
                            isSelected
                              ? "bg-zinc-900 text-zinc-50 dark:bg-white dark:text-zinc-950"
                              : "opacity-30 border-zinc-400 bg-transparent"
                          )}
                        >
                          {isSelected && <Check className="h-3 w-3" />}
                        </div>
                        <span>{source.name}</span>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>

        {/* Topic Dropdown */}
        <Popover open={openTopic} onOpenChange={setOpenTopic}>
          <PopoverTrigger
            render={
              <Button variant="outline" size="sm" className="h-9 border-dashed font-medium text-zinc-700 dark:text-zinc-300" />
            }
          >
            <span className="mr-2">Topic</span>
            <Badge variant="secondary" className="rounded-sm px-1 text-xs font-normal">
              {activeTopic === "all" ? "All" : getTopicLabel(activeTopic)}
            </Badge>
          </PopoverTrigger>
          <PopoverContent className="w-[240px] p-0" align="start">
            <Command>
              <CommandInput placeholder="Search topics..." />
              <CommandList>
                <CommandEmpty>No topic found.</CommandEmpty>
                <CommandGroup>
                  <CommandItem
                    value="all topics"
                    onSelect={() => { setTopic("all"); setOpenTopic(false); }}
                    className="cursor-pointer"
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        activeTopic === "all" ? "opacity-100" : "opacity-0"
                      )}
                    />
                    All topics
                  </CommandItem>
                  {TOPIC_ORDER.map((t) => (
                    <CommandItem
                      key={t.id}
                      value={t.label}
                      onSelect={() => { setTopic(t.id); setOpenTopic(false); }}
                      className="cursor-pointer"
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          activeTopic === t.id ? "opacity-100" : "opacity-0"
                        )}
                      />
                      <div className="flex flex-col">
                        <span>{t.label}</span>
                        <span className="text-[10px] text-zinc-500 dark:text-zinc-400">{t.description}</span>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>

      </div>
      
      {isPending && (
        <div className="flex items-center text-xs font-medium text-zinc-500 dark:text-zinc-400">
          <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
          Updating...
        </div>
      )}
    </div>
  );
}