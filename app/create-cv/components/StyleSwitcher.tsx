// app/create-cv/components/StyleSwitcher.tsx
"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { Download, Check, Sparkles } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { CvData, CvTemplateType, EMPTY_CV_DATA } from "../types";
import CvPreview from "./CvPreview";

interface Props {
  value: CvTemplateType;
  onChange: (template: CvTemplateType) => void;
  refreshKey?: number;
  previewData?: CvData;
}

type FilterCategory = "all" | "clean" | "sidebar" | "creative";

interface StyleOption {
  id: CvTemplateType;
  label: string;
  tag: string;
  hint: string;
  categories: FilterCategory[];
}

const FILTER_TABS: { id: FilterCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "clean", label: "ATS & Clean" },
  { id: "sidebar", label: "Sidebar" },
  { id: "creative", label: "Creative" },
];

const STYLE_OPTIONS: StyleOption[] = [
  {
    id: "modern",
    label: "Modern",
    tag: "ATS Ready",
    hint: "Clean sans-serif header with structured sections",
    categories: ["clean"],
  },
  {
    id: "classic",
    label: "Classic",
    tag: "Two-Column",
    hint: "Executive split sidebar for skills & profile",
    categories: ["sidebar", "clean"],
  },
  {
    id: "mono",
    label: "Mono",
    tag: "Developer",
    hint: "Technical monospace grid & crisp dividers",
    categories: ["clean"],
  },
  {
    id: "minimal",
    label: "Minimal",
    tag: "Editorial",
    hint: "Airy whitespace with refined serif typography",
    categories: ["clean"],
  },
  {
    id: "executive",
    label: "Executive",
    tag: "Gold & Dark",
    hint: "Bold dark sidebar with amber timeline accents",
    categories: ["sidebar", "creative"],
  },
  {
    id: "creative",
    label: "Ocean Wave",
    tag: "Navy & Blue",
    hint: "Curved navy sidebar with wave header & circle photo",
    categories: ["sidebar", "creative"],
  },
  {
    id: "noir",
    label: "Noir Yellow",
    tag: "Bold Editorial",
    hint: "Curved dark sidebar with canary yellow pill accents",
    categories: ["sidebar", "creative"],
  },
  {
    id: "canvas",
    label: "Studio Canvas",
    tag: "Artboard UI",
    hint: "Design window frame with bounding handles & timeline",
    categories: ["creative"],
  },
];

const DEMO_CV_DATA: CvData = {
  ...EMPTY_CV_DATA,
  fullName: "Aarav Sen",
  title: "Full-Stack Web Developer",
  email: "aarav.sen@example.com",
  phone: "+91 98765 43210",
  location: "Kolkata, India",
  summary:
    "Passionate developer experienced in building fast, scalable web applications with Next.js, TypeScript, and PostgreSQL.",
  skills: ["Next.js", "TypeScript", "React", "Supabase", "Tailwind CSS"],
};

function RealTemplateThumbnail({
  template,
  data,
}: {
  template: CvTemplateType;
  data: CvData;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.22);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;

    const update = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setScale(Number((w / 794).toFixed(4)));
      }
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={boxRef}
      className="relative w-full aspect-[1/1.38] bg-white border border-neutral-200 rounded-xs overflow-hidden shadow-2xs pointer-events-none select-none"
    >
      <div
        className="w-198.5 origin-top-left"
        style={{
          transform: `scale(${scale})`,
        }}
      >
        <CvPreview data={data} template={template} />
      </div>
    </div>
  );
}

type TemplateCounts = Record<string, number>;

let cachedCounts: TemplateCounts | null = null;

export default function StyleSwitcher({
  value,
  onChange,
  refreshKey = 0,
  previewData,
}: Props) {
  const [counts, setCounts] = useState<TemplateCounts>(cachedCounts ?? {});
  const [isLoaded, setIsLoaded] = useState<boolean>(cachedCounts !== null);
  const [activeFilter, setActiveFilter] = useState<FilterCategory>("all");
  const prevRefreshKeyRef = useRef<number>(refreshKey);

  const fetchStats = useCallback(async () => {
    const { data, error } = await supabase.rpc("get_cv_download_stats");
    if (error || !Array.isArray(data)) return;

    const updated: TemplateCounts = {};
    for (const row of data) {
      if (row.template) {
        updated[row.template] = Number(row.download_count) || 0;
      }
    }

    cachedCounts = updated;
    setCounts(updated);
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    const isRefreshIncrement = refreshKey > prevRefreshKeyRef.current;
    prevRefreshKeyRef.current = refreshKey;

    const timer = setTimeout(() => {
      if (isRefreshIncrement) {
        setCounts((prev) => {
          const next = {
            ...prev,
            [value]: (prev[value] ?? 0) + 1,
          };
          cachedCounts = next;
          return next;
        });
      }
      void fetchStats();
    }, 0);

    return () => clearTimeout(timer);
  }, [refreshKey, value, fetchStats]);

  const totalDownloads = Object.values(counts).reduce((acc, n) => acc + n, 0);

  const effectiveData =
    previewData && previewData.fullName?.trim() ? previewData : DEMO_CV_DATA;

  const filteredOptions =
    activeFilter === "all"
      ? STYLE_OPTIONS
      : STYLE_OPTIONS.filter((opt) => opt.categories.includes(activeFilter));

  return (
    <div className="w-full bg-white border border-neutral-300 rounded-xs p-3 sm:p-4 shadow-2xs space-y-3 print:hidden">
      {/* হেডার */}
      <div className="flex items-center justify-between border-b border-neutral-200 pb-2.5 gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-neutral-900" />
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-900">
            CV Templates ({STYLE_OPTIONS.length})
          </span>
        </div>

        <span className="inline-flex items-center justify-center gap-1 min-w-23 h-5.5 px-2 py-0.5 bg-neutral-100 border border-neutral-200 rounded-xs text-[10px] font-mono text-neutral-700 shrink-0">
          <Download className="h-2.5 w-2.5 text-emerald-600 shrink-0" />
          <span>{isLoaded ? `${totalDownloads} Downloads` : "..."}</span>
        </span>
      </div>

      {/* স্লিম ক্যাটাগরি ফিল্টার বার */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
        {FILTER_TABS.map((tab) => {
          const isSelected = activeFilter === tab.id;
          const tabCount =
            tab.id === "all"
              ? STYLE_OPTIONS.length
              : STYLE_OPTIONS.filter((o) => o.categories.includes(tab.id))
                  .length;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFilter(tab.id)}
              className={`px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider rounded-xs border transition-colors shrink-0 cursor-pointer ${
                isSelected
                  ? "bg-neutral-950 text-white border-neutral-950 font-bold"
                  : "bg-neutral-50 text-neutral-600 border-neutral-200 hover:border-neutral-400 hover:text-neutral-950"
              }`}
            >
              {tab.label} ({tabCount})
            </button>
          );
        })}
      </div>

      {/* ২-কলামের আসল প্রিভিউ কার্ড গ্রিড */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {filteredOptions.map((opt) => {
          const isActive = value === opt.id;
          const count = counts[opt.id] ?? 0;

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              className={`group text-left rounded-xs border p-2 transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                isActive
                  ? "bg-neutral-950 text-white border-neutral-950 shadow-sm ring-1 ring-neutral-950"
                  : "bg-neutral-50/70 text-neutral-900 border-neutral-200 hover:border-neutral-900 hover:bg-white"
              }`}
            >
              {/* আসল CvPreview থাম্বনেইল */}
              <div className="relative w-full">
                <RealTemplateThumbnail template={opt.id} data={effectiveData} />

                {isActive && (
                  <span className="absolute top-1.5 right-1.5 h-5 w-5 rounded-full bg-neutral-950 text-emerald-400 border border-white/20 flex items-center justify-center shadow-xs">
                    <Check className="h-3 w-3" />
                  </span>
                )}

                <span
                  className={`absolute bottom-1.5 left-1.5 px-1.5 py-0.5 text-[8.5px] font-mono uppercase rounded-2xs border ${
                    isActive
                      ? "bg-neutral-950/90 text-white border-neutral-700"
                      : "bg-white/95 text-neutral-700 border-neutral-200"
                  }`}
                >
                  {opt.tag}
                </span>
              </div>

              {/* কার্ডের নিচের টাইটেল ও বিবরণ */}
              <div className="space-y-0.5 px-0.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold tracking-tight">
                    {opt.label}
                  </span>
                  {count > 0 && (
                    <span
                      className={`text-[9.5px] font-mono px-1.5 rounded-xs shrink-0 ${
                        isActive
                          ? "bg-white/15 text-emerald-300"
                          : "bg-neutral-200/80 text-neutral-700"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </div>

                <p
                  className={`text-[10px] leading-snug line-clamp-2 ${
                    isActive ? "text-neutral-300" : "text-neutral-500"
                  }`}
                >
                  {opt.hint}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
