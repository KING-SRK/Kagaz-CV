// app/create-cv/page.tsx
"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Download,
  Loader2,
  RotateCcw,
  FileEdit,
  LayoutTemplate,
  Eye,
  AlertCircle,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import {
  CvData,
  CvTemplateType,
  EMPTY_CV_DATA,
  mapProfileToCvData,
} from "./types";
import CvPreview from "./components/CvPreview";
import CvEditorPanel from "./components/CvEditorPanel";
import StyleSwitcher from "./components/StyleSwitcher";

const A4_BASE_WIDTH = 794; // 210mm at ~96dpi

const CV_SECTION_LIMITS = {
  experience: 4,
  projects: 4,
  education: 3,
  skills: 15,
  socialLinks: 4,
  certifications: 4,
  languages: 5,
  achievements: 3,
  volunteer: 3,
  publications: 3,
  hobbies: 6,
  references: 2,
};

const CV_CHAR_LIMITS = {
  fullName: 50,
  title: 60,
  email: 60,
  phone: 25,
  location: 60,
  summary: 320,
  responsibilities: 220,
  projectDescription: 200,
  objective: 200,
  volunteerDescription: 160,
  customSectionContent: 300,
  declarationText: 180,
};

function getMissingRequiredFields(cv: CvData): string[] {
  const missing: string[] = [];
  if (!cv.fullName?.trim()) missing.push("Full Name");
  if (!cv.email?.trim()) missing.push("Email");
  if (!cv.phone?.trim()) missing.push("Phone");
  if (!cv.location?.trim()) missing.push("Location");
  if (!cv.summary?.trim()) missing.push("Summary");

  const hasValidEducation = (cv.education || []).some(
    (edu) => edu.degree?.trim() && edu.institution?.trim(),
  );
  if (!hasValidEducation) missing.push("Education");

  const hasValidSkill = (cv.skills || []).some((s) => s?.trim());
  if (!hasValidSkill) missing.push("Core Skills");

  return missing;
}

// নির্ধারিত ক্যারেক্টার সীমার বেশি হলে মাঝখান থেকে না কেটে ফাঁকা ("") করে দেবে
const clipOrClear = (val: unknown, max: number) => {
  if (typeof val !== "string") return "";
  const trimmed = val.trim();
  if (!trimmed) return "";
  return trimmed.length > max ? "" : trimmed;
};

function enforceCvLimits(raw: CvData): CvData {
  return {
    ...raw,
    fullName: clipOrClear(raw.fullName, CV_CHAR_LIMITS.fullName),
    title: clipOrClear(raw.title, CV_CHAR_LIMITS.title),
    email: clipOrClear(raw.email, CV_CHAR_LIMITS.email),
    phone: clipOrClear(raw.phone, CV_CHAR_LIMITS.phone),
    location: clipOrClear(raw.location, CV_CHAR_LIMITS.location),
    summary: clipOrClear(raw.summary, CV_CHAR_LIMITS.summary),
    objective: clipOrClear(raw.objective, CV_CHAR_LIMITS.objective),
    customSectionContent: clipOrClear(
      raw.customSectionContent,
      CV_CHAR_LIMITS.customSectionContent,
    ),
    declarationText: clipOrClear(
      raw.declarationText,
      CV_CHAR_LIMITS.declarationText,
    ),

    experience: (raw.experience || [])
      .slice(0, CV_SECTION_LIMITS.experience)
      .map((exp) => ({
        ...exp,
        company: clipOrClear(exp.company, 60),
        designation: clipOrClear(exp.designation, 60),
        startDate: clipOrClear(exp.startDate, 25),
        endDate: clipOrClear(exp.endDate, 25),
        responsibilities: clipOrClear(
          exp.responsibilities,
          CV_CHAR_LIMITS.responsibilities,
        ),
      })),

    projects: (raw.projects || [])
      .slice(0, CV_SECTION_LIMITS.projects)
      .map((proj) => ({
        ...proj,
        title: clipOrClear(proj.title, 60),
        technologies: clipOrClear(proj.technologies, 70),
        description: clipOrClear(
          proj.description,
          CV_CHAR_LIMITS.projectDescription,
        ),
      })),

    education: (raw.education || [])
      .slice(0, CV_SECTION_LIMITS.education)
      .map((edu) => ({
        ...edu,
        degree: clipOrClear(edu.degree, 60),
        institution: clipOrClear(edu.institution, 70),
        startYear: clipOrClear(edu.startYear, 15),
        endYear: clipOrClear(edu.endYear, 15),
      })),

    skills: (raw.skills || [])
      .map((s) => clipOrClear(s, 30))
      .filter(Boolean)
      .slice(0, CV_SECTION_LIMITS.skills),

    socialLinks: (raw.socialLinks || [])
      .slice(0, CV_SECTION_LIMITS.socialLinks)
      .map((link) => ({
        ...link,
        platform: clipOrClear(link.platform, 25),
        url: clipOrClear(link.url, 80),
      })),

    certifications: (raw.certifications || [])
      .slice(0, CV_SECTION_LIMITS.certifications)
      .map((cert) => ({
        ...cert,
        title: clipOrClear(cert.title, 60),
        issuer: clipOrClear(cert.issuer, 40),
      })),

    languages: (raw.languages || [])
      .map((l) => clipOrClear(l, 30))
      .filter(Boolean)
      .slice(0, CV_SECTION_LIMITS.languages),

    achievements: (raw.achievements || [])
      .slice(0, CV_SECTION_LIMITS.achievements)
      .map((ach) => ({
        ...ach,
        title: clipOrClear(ach.title, 60),
        issuer: clipOrClear(ach.issuer, 40),
      })),

    volunteer: (raw.volunteer || [])
      .slice(0, CV_SECTION_LIMITS.volunteer)
      .map((vol) => ({
        ...vol,
        role: clipOrClear(vol.role, 50),
        organization: clipOrClear(vol.organization, 60),
        description: clipOrClear(
          vol.description,
          CV_CHAR_LIMITS.volunteerDescription,
        ),
      })),

    publications: (raw.publications || [])
      .slice(0, CV_SECTION_LIMITS.publications)
      .map((pub) => ({
        ...pub,
        title: clipOrClear(pub.title, 70),
        publisher: clipOrClear(pub.publisher, 40),
      })),

    hobbies: (raw.hobbies || [])
      .map((h) => clipOrClear(h, 30))
      .filter(Boolean)
      .slice(0, CV_SECTION_LIMITS.hobbies),

    references: (raw.references || [])
      .slice(0, CV_SECTION_LIMITS.references)
      .map((ref) => ({
        ...ref,
        name: clipOrClear(ref.name, 45),
        designation: clipOrClear(ref.designation, 50),
        contact: clipOrClear(ref.contact, 50),
      })),
  };
}

const tabContentVariants = {
  enter: {
    y: 5,
    opacity: 0,
  },
  center: {
    y: 0,
    opacity: 1,
  },
  exit: {
    y: -3,
    opacity: 0,
  },
};

export default function CreateCvPage() {
  const [cvData, setCvData] = useState<CvData>(EMPTY_CV_DATA);
  const [template, setTemplate] = useState<CvTemplateType>("modern");
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [hasSutraNetAccount, setHasSutraNetAccount] = useState(false);
  const [validationNotice, setValidationNotice] = useState<string | null>(null);

  const [leftTab, setLeftTab] = useState<"details" | "templates">("details");

  const [mobileView, setMobileView] = useState<
    "editor" | "templates" | "preview"
  >("editor");

  const [isPrinting, setIsPrinting] = useState(false);
  const [statsRefreshKey, setStatsRefreshKey] = useState(0);

  const previewContainerRef = useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = useState(1);

  const missingFields = getMissingRequiredFields(cvData);
  const canDownloadCv = missingFields.length === 0;
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const switchDesktopTab = (nextTab: "details" | "templates") => {
    if (nextTab === leftTab) return;
    setLeftTab(nextTab);
  };

  const fetchSutraNetData = useCallback(async () => {
    const activeId =
      typeof window !== "undefined"
        ? localStorage.getItem("kagaz_active_id")
        : null;

    if (!activeId) return { found: false, data: null };

    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        activeId,
      );
    const column = isUuid ? "id" : "kagaz_id";

    const { data, error } = await supabase
      .from("profiles")
      .select("*, profile_education(*)")
      .eq(column, activeId)
      .maybeSingle();

    if (!error && data) {
      return { found: true, data: data as Record<string, unknown> };
    }
    return { found: false, data: null };
  }, []);

  useEffect(() => {
    let isMounted = true;
    fetchSutraNetData().then((res) => {
      if (!isMounted) return;
      if (res.found && res.data) {
        setHasSutraNetAccount(true);
        setCvData(enforceCvLimits(mapProfileToCvData(res.data)));
      } else {
        setHasSutraNetAccount(false);
      }
      setLoadingProfile(false);
    });
    return () => {
      isMounted = false;
    };
  }, [fetchSutraNetData]);

  useEffect(() => {
    const container = previewContainerRef.current;
    if (!container) return;

    const updateScale = () => {
      const availableWidth = container.clientWidth;
      if (availableWidth > 0 && availableWidth < A4_BASE_WIDTH) {
        setPreviewScale(Number((availableWidth / A4_BASE_WIDTH).toFixed(4)));
      } else {
        setPreviewScale(1);
      }
    };

    updateScale();

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(updateScale);
      observer.observe(container);
    }

    window.addEventListener("resize", updateScale);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", updateScale);
    };
  }, [mobileView, loadingProfile, template]);

  const logCvDownload = useCallback(() => {
    if (!canDownloadCv) return;
    const trimmedName = cvData.fullName.trim();
    if (!trimmedName && !hasSutraNetAccount) return;

    const identityKey = trimmedName
      ? trimmedName.toLowerCase()
      : "registered_user";
    const sessionKey = `cv_logged_${template}_${identityKey}`;
    const alreadyLogged =
      typeof window !== "undefined" && sessionStorage.getItem(sessionKey);

    if (alreadyLogged) return;

    if (typeof window !== "undefined") {
      sessionStorage.setItem(sessionKey, "1");
    }

    const payload = {
      full_name: trimmedName || null,
      title: cvData.title.trim() || null,
      location: cvData.location.trim() || null,
      email: hasSutraNetAccount ? null : cvData.email.trim() || null,
      phone: hasSutraNetAccount ? null : cvData.phone.trim() || null,
      template,
      skills: hasSutraNetAccount ? [] : cvData.skills || [],
      is_guest: !hasSutraNetAccount,
    };

    supabase
      .from("guest_cv_logs")
      .insert(payload)
      .then(({ error }) => {
        if (error) {
          console.error("CV download log error:", error.message);
        } else {
          setStatsRefreshKey((prev) => prev + 1);
        }
      });
  }, [canDownloadCv, cvData, hasSutraNetAccount, template]);

  useEffect(() => {
    const onBeforePrint = () => {
      if (!canDownloadCv) return;
      setIsPrinting(true);
    };
    const onAfterPrint = () => {
      setIsPrinting(false);
      logCvDownload();
    };

    window.addEventListener("beforeprint", onBeforePrint);
    window.addEventListener("afterprint", onAfterPrint);
    return () => {
      window.removeEventListener("beforeprint", onBeforePrint);
      window.removeEventListener("afterprint", onAfterPrint);
    };
  }, [canDownloadCv, logCvDownload]);

  const handleDownloadPdf = () => {
    const currentMissing = getMissingRequiredFields(cvData);
    if (currentMissing.length > 0) {
      setValidationNotice(
        `Complete required fields before downloading: ${currentMissing.join(", ")}`,
      );
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = setTimeout(() => {
        setValidationNotice(null);
      }, 4000);
      return;
    }

    setValidationNotice(null);
    setIsPrinting(true);

    const trimmedName = cvData.fullName.trim();
    const identityKey = trimmedName
      ? trimmedName.toLowerCase()
      : "registered_user";
    const sessionKey = `cv_logged_${template}_${identityKey}`;
    const alreadyLogged =
      typeof window !== "undefined" && sessionStorage.getItem(sessionKey);

    if (!alreadyLogged) {
      if (typeof window !== "undefined") {
        sessionStorage.setItem(sessionKey, "1");
      }

      const payload = {
        full_name: trimmedName || null,
        title: cvData.title.trim() || null,
        location: cvData.location.trim() || null,
        email: hasSutraNetAccount ? null : cvData.email.trim() || null,
        phone: hasSutraNetAccount ? null : cvData.phone.trim() || null,
        template,
        skills: hasSutraNetAccount ? [] : cvData.skills || [],
        is_guest: !hasSutraNetAccount,
      };

      supabase
        .from("guest_cv_logs")
        .insert(payload)
        .then(({ error }) => {
          if (error) {
            console.error("CV download log error:", error.message);
          } else {
            setStatsRefreshKey((prev) => prev + 1);
          }
        });
    }

    setTimeout(() => {
      window.print();
      setTimeout(() => {
        setIsPrinting(false);
      }, 600);
    }, 80);
  };

  const handleReloadProfile = async () => {
    setLoadingProfile(true);
    const res = await fetchSutraNetData();
    if (res.found && res.data) {
      setHasSutraNetAccount(true);
      setCvData(enforceCvLimits(mapProfileToCvData(res.data)));
    }
    setLoadingProfile(false);
  };

  return (
    <div className="min-h-[calc(100vh-64px)] bg-neutral-100 text-neutral-900 flex flex-col relative overflow-x-clip print:min-h-0 print:bg-white print:overflow-visible">
      <style jsx global>{`
        @page {
          size: A4 portrait;
          margin: 5mm;
        }
        @media print {
          html,
          body {
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
            height: auto !important;
            overflow: visible !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body > header,
          body > div > header,
          nav,
          footer {
            display: none !important;
          }
          #cv-printable-area {
            display: flex !important;
            flex-direction: column !important;
            position: static !important;
            width: 100% !important;
            max-width: 100% !important;
            min-height: 287mm !important;
            margin: 0 !important;
            padding: 0 !important;
            border: 1px solid #e5e5e5 !important;
            box-shadow: none !important;
            transform: none !important;
            zoom: 1 !important;
          }
        }
        .thin-scrollbar::-webkit-scrollbar {
          width: 5px;
          height: 5px;
        }
        .thin-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .thin-scrollbar::-webkit-scrollbar-thumb {
          background: #d4d4d4;
          border-radius: 9999px;
        }
        .thin-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #737373;
        }
        .thin-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: #d4d4d4 transparent;
        }
      `}</style>

      {/* 📱 স্টিকি মোবাইল ভিউ সুইচার */}
      <div className="sticky top-16 z-30 flex lg:hidden bg-white border-b border-neutral-300 px-3 sm:px-4 py-2 shadow-xs print:hidden">
        <div className="relative flex w-full bg-neutral-100 border border-neutral-200 p-1 rounded-xs">
          {(
            [
              { id: "editor", label: "Details", icon: FileEdit },
              { id: "templates", label: "Designs", icon: LayoutTemplate },
              { id: "preview", label: "Preview", icon: Eye },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = mobileView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMobileView(tab.id)}
                className={`relative z-10 flex-1 inline-flex items-center justify-center gap-1 py-1.5 text-[10.5px] font-mono uppercase rounded-xs transition-colors duration-200 cursor-pointer ${
                  isActive
                    ? "text-white font-bold"
                    : "text-neutral-600 hover:text-neutral-950"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="cvMobileTabIndicator"
                    transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    className="absolute inset-0 bg-neutral-950 rounded-xs shadow-2xs"
                  />
                )}
                <Icon className="relative z-20 h-3 w-3 shrink-0" />
                <span className="relative z-20">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* MAIN WORKSPACE */}
      {loadingProfile ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-2 py-20">
          <Loader2 className="h-6 w-6 animate-spin text-neutral-900" />
          <p className="text-xs font-mono uppercase text-neutral-500">
            Preparing CV Workspace...
          </p>
        </div>
      ) : (
        <div className="w-full mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-4 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 lg:h-[calc(100vh-80px)] lg:overflow-hidden print:block print:w-full print:h-auto print:overflow-visible print:p-0 print:m-0">
          {/* LEFT PANEL */}
          <div
            className={`w-full min-w-0 lg:col-span-5 lg:h-full lg:overflow-y-auto thin-scrollbar lg:pr-2 pb-28 space-y-3 sm:space-y-4 print:hidden ${
              mobileView === "preview" ? "hidden lg:block" : "block"
            }`}
          >
            {missingFields.length > 0 && (
              <div className="p-2.5 bg-amber-50 border border-amber-300 text-amber-950 rounded-xs text-[11px] font-mono flex items-start gap-2">
                <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Required to download CV:{" "}
                  <strong>{missingFields.join(", ")}</strong>
                </span>
              </div>
            )}

            <div className="hidden lg:block sticky top-0 z-20 bg-neutral-100/90 backdrop-blur-xs pt-0.5 pb-1">
              <div className="relative grid grid-cols-2 p-1 bg-white border border-neutral-300 rounded-xs shadow-2xs">
                <button
                  type="button"
                  onClick={() => switchDesktopTab("details")}
                  className={`relative z-10 flex items-center justify-center gap-1.5 py-2 text-xs font-mono uppercase tracking-wider rounded-xs transition-colors duration-200 cursor-pointer ${
                    leftTab === "details"
                      ? "text-white font-bold"
                      : "text-neutral-600 hover:text-neutral-950"
                  }`}
                >
                  {leftTab === "details" && (
                    <motion.div
                      layoutId="cvDesktopTabIndicator"
                      transition={{
                        type: "spring",
                        stiffness: 450,
                        damping: 32,
                      }}
                      className="absolute inset-0 bg-neutral-950 rounded-xs shadow-xs"
                    />
                  )}
                  <FileEdit className="relative z-20 h-3.5 w-3.5" />
                  <span className="relative z-20">Edit Details</span>
                </button>

                <button
                  type="button"
                  onClick={() => switchDesktopTab("templates")}
                  className={`relative z-10 flex items-center justify-center gap-1.5 py-2 text-xs font-mono uppercase tracking-wider rounded-xs transition-colors duration-200 cursor-pointer ${
                    leftTab === "templates"
                      ? "text-white font-bold"
                      : "text-neutral-600 hover:text-neutral-950"
                  }`}
                >
                  {leftTab === "templates" && (
                    <motion.div
                      layoutId="cvDesktopTabIndicator"
                      transition={{
                        type: "spring",
                        stiffness: 450,
                        damping: 32,
                      }}
                      className="absolute inset-0 bg-neutral-950 rounded-xs shadow-xs"
                    />
                  )}
                  <LayoutTemplate className="relative z-20 h-3.5 w-3.5" />
                  <span className="relative z-20">Templates</span>
                </button>
              </div>
            </div>

            <div className="hidden lg:block overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={leftTab}
                  variants={tabContentVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{
                    duration: 0.16,
                    ease: "easeOut",
                  }}
                >
                  {leftTab === "details" ? (
                    <CvEditorPanel cvData={cvData} setCvData={setCvData} />
                  ) : (
                    <StyleSwitcher
                      value={template}
                      onChange={setTemplate}
                      refreshKey={statsRefreshKey}
                      previewData={cvData}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="block lg:hidden overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={mobileView}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                >
                  {mobileView === "editor" && (
                    <CvEditorPanel cvData={cvData} setCvData={setCvData} />
                  )}
                  {mobileView === "templates" && (
                    <div className="space-y-3">
                      <StyleSwitcher
                        value={template}
                        onChange={(newTpl) => {
                          setTemplate(newTpl);
                        }}
                        refreshKey={statsRefreshKey}
                        previewData={cvData}
                      />
                      <button
                        type="button"
                        onClick={() => setMobileView("preview")}
                        className="w-full py-2.5 bg-neutral-900 text-white text-xs font-mono uppercase tracking-wider rounded-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5 text-emerald-400" />
                        <span>See Selected Design Preview</span>
                      </button>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* RIGHT PANEL: DYNAMIC AUTO-FIT A4 PAPER */}
          <div
            className={`w-full min-w-0 lg:col-span-7 lg:h-full lg:overflow-y-auto thin-scrollbar flex-col items-center pb-4 print:block print:w-full print:h-auto print:overflow-visible print:p-0 print:m-0 ${
              mobileView === "preview" ? "flex" : "hidden lg:flex"
            }`}
          >
            <div
              ref={previewContainerRef}
              className="w-full flex justify-center overflow-x-hidden print:block print:w-full print:h-auto print:overflow-visible"
            >
              <div
                className="w-198.5 max-w-none origin-top shrink-0 print:w-[210mm] print:zoom-100"
                style={isPrinting ? undefined : { zoom: previewScale }}
              >
                <CvPreview data={cvData} template={template} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING CONTROL DOCK */}
      <div className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-40 flex flex-col items-end gap-1.5 print:hidden">
        {validationNotice && (
          <div className="max-w-xs sm:max-w-sm bg-red-600 text-white text-[11px] font-mono px-3 py-2 rounded-xs shadow-lg">
            {validationNotice}
          </div>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2 bg-white/95 backdrop-blur-md border border-neutral-300 p-1.5 sm:p-2 rounded-md shadow-2xl">
          {hasSutraNetAccount && (
            <button
              type="button"
              onClick={handleReloadProfile}
              title="Reload data from SutraNet profile"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 border border-neutral-300 bg-white text-[10px] font-mono uppercase text-neutral-800 hover:bg-neutral-100 rounded-xs cursor-pointer transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reload</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isPrinting || !canDownloadCv}
            title={
              !canDownloadCv
                ? `Missing: ${missingFields.join(", ")}`
                : "Download CV as PDF"
            }
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 bg-neutral-950 text-white text-[10px] font-mono uppercase tracking-wider rounded-xs hover:bg-neutral-800 cursor-pointer shadow-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="h-3.5 w-3.5 text-emerald-400" />
            <span>
              {isPrinting
                ? "Preparing..."
                : !canDownloadCv
                  ? "Complete Required Fields"
                  : "Download PDF"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
