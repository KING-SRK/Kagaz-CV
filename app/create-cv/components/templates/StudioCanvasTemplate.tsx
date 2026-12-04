// app/create-cv/components/templates/StudioCanvasTemplate.tsx
"use client";

import {
  MapPin,
  Phone,
  Mail,
  Globe,
  ArrowDownRight,
  PenTool,
  ShieldCheck,
} from "lucide-react";
import { CvData } from "../../types";
import { getResolvedCvData } from "../CvPreview";

interface Props {
  rawData: CvData;
}

export default function StudioCanvasTemplate({ rawData }: Props) {
  const hasAnyInput = Boolean(
    rawData.avatarUrl ||
    rawData.fullName?.trim() ||
    rawData.title?.trim() ||
    rawData.email?.trim() ||
    rawData.phone?.trim() ||
    rawData.location?.trim() ||
    rawData.objective?.trim() ||
    rawData.summary?.trim() ||
    rawData.experience?.some(
      (e) =>
        e.designation?.trim() ||
        e.company?.trim() ||
        e.responsibilities?.trim(),
    ) ||
    rawData.projects?.some((p) => p.title?.trim() || p.description?.trim()) ||
    rawData.education?.some(
      (ed) => ed.degree?.trim() || ed.institution?.trim(),
    ) ||
    rawData.skills?.some((s) => s.trim()),
  );

  const data: CvData = getResolvedCvData(rawData);
  const { visibility } = data;

  const hasContact = Boolean(
    data.location ||
    data.phone ||
    data.email ||
    (visibility.socialLinks && data.socialLinks.length > 0),
  );

  const hasPersonal = Boolean(
    data.personalDetails.dob ||
    data.personalDetails.gender ||
    data.personalDetails.nationality ||
    data.personalDetails.noticePeriod,
  );

  const rightHeadingClass =
    "text-xs font-mono font-extrabold uppercase tracking-[0.16em] text-neutral-950 mb-3";

  return (
    <div
      id="cv-printable-area"
      className="relative bg-[#EAEAEA] text-neutral-950 font-sans w-full min-h-[297mm] shadow-lg border border-neutral-300 p-6 sm:p-8 flex flex-col print:w-full print:max-w-none print:min-h-[270mm] print:shadow-none print:border-none"
    >
      {!hasAnyInput && (
        <div className="mb-4 px-3 py-1 bg-white border border-neutral-900 text-neutral-900 text-[10px] font-mono uppercase tracking-wider flex items-center justify-between print:hidden">
          <span>Studio Canvas Preview</span>
          <span>Type in any field on the left to update live</span>
        </div>
      )}

      {/* MAIN TWO-COLUMN STUDIO WORKSPACE */}
      <div className="grid grid-cols-12 gap-7 flex-1 min-w-0 items-start">
        {/* ==================== LEFT ARTBOARD WINDOW FRAME (5 COLS) ==================== */}
        <aside className="col-span-5 min-w-0 relative bg-white border-2 border-neutral-950 shadow-sm">
          {/* বাউন্ডিং বক্সের ৮টি সিলেকশন হ্যান্ডেল */}
          <span className="absolute -top-1.5 -left-1.5 h-2.5 w-2.5 bg-white border-2 border-neutral-950 z-20" />
          <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 h-2.5 w-2.5 bg-white border-2 border-neutral-950 z-20" />
          <span className="absolute -top-1.5 -right-1.5 h-2.5 w-2.5 bg-white border-2 border-neutral-950 z-20" />
          <span className="absolute top-1/2 -translate-y-1/2 -left-1.5 h-2.5 w-2.5 bg-white border-2 border-neutral-950 z-20" />
          <span className="absolute top-1/2 -translate-y-1/2 -right-1.5 h-2.5 w-2.5 bg-white border-2 border-neutral-950 z-20" />
          <span className="absolute -bottom-1.5 -left-1.5 h-2.5 w-2.5 bg-white border-2 border-neutral-950 z-20" />
          <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 h-2.5 w-2.5 bg-white border-2 border-neutral-950 z-20" />
          <span className="absolute -bottom-1.5 -right-1.5 h-2.5 w-2.5 bg-white border-2 border-neutral-950 z-20" />

          {/* উইন্ডো টপ টাইটেল বার */}
          <div className="px-3.5 py-2 border-b-2 border-neutral-950 flex items-center justify-between text-[10px] font-mono font-bold uppercase tracking-widest">
            <span>CV RESUME</span>
            <div className="flex items-center gap-2 text-xs leading-none">
              <span>—</span>
              <span className="inline-block h-2 w-2 border border-neutral-950" />
              <span>×</span>
            </div>
          </div>

          {/* প্রোফাইল ছবি + ওভারল্যাপিং রোল ব্যাজ */}
          <div className="relative bg-neutral-200 border-b border-neutral-200">
            {visibility.photo && data.avatarUrl ? (
              <div className="w-full h-56 overflow-hidden grayscale contrast-110">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={data.avatarUrl}
                  alt={data.fullName || "Profile"}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="w-full h-44 bg-neutral-200 flex items-center justify-center text-5xl font-black text-neutral-900">
                {(data.fullName || "U").charAt(0).toUpperCase()}
              </div>
            )}

            {/* ছবির ডান কোণায় পেন টুল ব্যাজ */}
            <div className="absolute top-3 right-3 h-7 w-7 bg-white border-2 border-neutral-950 flex items-center justify-center shadow-2xs">
              <PenTool className="h-3.5 w-3.5 text-neutral-950" />
            </div>

            {/* নিচে-ডানে বাউন্ডিং বক্স স্টাইল রোল/টাইটেল ব্যাজ */}
            {data.title && (
              <div className="relative z-10 -mt-5 ml-auto mr-3 max-w-[78%] bg-white border-2 border-neutral-950 px-3 py-1.5 text-center shadow-2xs">
                <span className="absolute -top-1 -left-1 h-1.5 w-1.5 bg-white border border-neutral-950" />
                <span className="absolute -top-1 -right-1 h-1.5 w-1.5 bg-white border border-neutral-950" />
                <span className="absolute -bottom-1 -left-1 h-1.5 w-1.5 bg-white border border-neutral-950" />
                <span className="absolute -bottom-1 -right-1 h-1.5 w-1.5 bg-white border border-neutral-950" />
                <p className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-neutral-950 leading-tight wrap-break-word">
                  {data.title}
                </p>
              </div>
            )}
          </div>

          {/* নাম, কন্টাক্ট ও স্কিলস */}
          <div className="p-5 space-y-5">
            {/* বড় কনডেন্সড নাম ও ডানদিকে অ্যারো */}
            <div className="pb-4 border-b border-neutral-300 flex items-end justify-between gap-2">
              <div className="min-w-0 flex-1">
                <h1 className="text-3xl font-black uppercase tracking-tight text-neutral-950 leading-[0.95] wrap-break-word">
                  {data.fullName}
                </h1>
                {visibility.sutraNetBadge && data.kagazId && (
                  <a
                    href={`/p/${data.kagazId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 bg-neutral-950 text-white text-[9.5px] font-mono hover:bg-neutral-800 transition-colors"
                  >
                    {data.isVerified && (
                      <ShieldCheck className="h-3 w-3 text-emerald-400" />
                    )}
                    <span>ID: {data.kagazId}</span>
                  </a>
                )}
              </div>
              <ArrowDownRight className="h-5 w-5 text-neutral-950 shrink-0 stroke-[1.75]" />
            </div>

            {/* CONTACT */}
            {hasContact && (
              <div className="pb-4 border-b border-neutral-300 space-y-2 text-[10.5px] font-mono text-neutral-800 wrap-break-word">
                {data.location && (
                  <div className="flex items-start gap-2">
                    <MapPin className="h-3.5 w-3.5 text-neutral-950 shrink-0 mt-0.5" />
                    <span>{data.location}</span>
                  </div>
                )}
                {data.phone && (
                  <div className="flex items-start gap-2">
                    <Phone className="h-3.5 w-3.5 text-neutral-950 shrink-0 mt-0.5" />
                    <span>{data.phone}</span>
                  </div>
                )}
                {data.email && (
                  <div className="flex items-start gap-2">
                    <Mail className="h-3.5 w-3.5 text-neutral-950 shrink-0 mt-0.5" />
                    <span>{data.email}</span>
                  </div>
                )}
                {visibility.socialLinks &&
                  data.socialLinks.map((link) => (
                    <div key={link.id} className="flex items-start gap-2">
                      <Globe className="h-3.5 w-3.5 text-neutral-950 shrink-0 mt-0.5" />
                      <span>{link.url.replace(/^https?:\/\//, "")}</span>
                    </div>
                  ))}
              </div>
            )}

            {/* SKILLS (ছবির মতো সলিড ব্ল্যাক ও হোয়াইট বর্ডার বার) */}
            {visibility.skills && data.skills.length > 0 && (
              <div className="space-y-2.5">
                <h2 className="text-xs font-mono font-extrabold uppercase tracking-wider text-neutral-950">
                  Skills
                </h2>
                <div className="space-y-2.5">
                  {data.skills.map((skill, idx) => (
                    <div key={`${skill}-${idx}`} className="space-y-1">
                      <p className="text-[10.5px] font-mono text-neutral-800 truncate">
                        {skill}
                      </p>
                      <div className="w-full h-1.5 border border-neutral-950 bg-white flex">
                        <div className="h-full w-4/5 bg-neutral-950" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* LANGUAGES & HOBBIES */}
            {((visibility.languages && data.languages.length > 0) ||
              (visibility.hobbies && data.hobbies.length > 0)) && (
              <div className="pt-3 border-t border-neutral-300 space-y-2 text-[10.5px] font-mono">
                {visibility.languages && data.languages.length > 0 && (
                  <div>
                    <p className="font-bold uppercase text-neutral-950 mb-0.5">
                      Languages
                    </p>
                    <p className="text-neutral-700">
                      {data.languages.join(" / ")}
                    </p>
                  </div>
                )}
                {visibility.hobbies && data.hobbies.length > 0 && (
                  <div>
                    <p className="font-bold uppercase text-neutral-950 mb-0.5">
                      Interests
                    </p>
                    <p className="text-neutral-700">
                      {data.hobbies.join(" / ")}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* PERSONAL DETAILS */}
            {visibility.personalDetails && hasPersonal && (
              <div className="pt-3 border-t border-neutral-300 space-y-0.5 text-[10px] font-mono text-neutral-700">
                <p className="font-bold uppercase text-neutral-950 mb-1">
                  Personal Info
                </p>
                {data.personalDetails.dob && (
                  <p>DOB: {data.personalDetails.dob}</p>
                )}
                {data.personalDetails.gender && (
                  <p>Gender: {data.personalDetails.gender}</p>
                )}
                {data.personalDetails.nationality && (
                  <p>Nationality: {data.personalDetails.nationality}</p>
                )}
                {data.personalDetails.noticePeriod && (
                  <p>Notice: {data.personalDetails.noticePeriod}</p>
                )}
              </div>
            )}
          </div>
        </aside>

        {/* ==================== RIGHT CANVAS CONTENT (7 COLS) ==================== */}
        <main className="col-span-7 min-w-0 pt-2 space-y-6">
          {/* MY PROFILE / SUMMARY */}
          {((visibility.summary && data.summary.trim()) ||
            (visibility.objective && data.objective.trim())) && (
            <section>
              <h2 className={rightHeadingClass}>My Profile</h2>
              <p className="text-[11px] font-mono text-neutral-800 leading-relaxed whitespace-pre-line">
                {data.summary.trim() ? data.summary : data.objective}
              </p>
            </section>
          )}

          {/* EDUCATION (বর্গাকার স্কোয়ার-ডট টাইমলাইন সহ ছবির মতো) */}
          {visibility.education && data.education.length > 0 && (
            <section>
              <h2 className={rightHeadingClass}>Education</h2>
              <div className="relative pl-5 border-l border-neutral-900 space-y-4">
                {data.education.map((edu) => (
                  <div key={edu.id} className="relative space-y-1">
                    {/* সাদা বর্গাকার টাইমলাইন নোড */}
                    <span className="absolute left-[-24.5px] top-0.5 h-2 w-2 bg-[#EAEAEA] border-[1.5px] border-neutral-950" />
                    <div className="pb-1 border-b border-neutral-400">
                      <h3 className="text-[11.5px] font-bold text-neutral-950">
                        {edu.degree}
                      </h3>
                    </div>
                    <div className="flex items-baseline justify-between gap-2 text-[10.5px] font-mono text-neutral-700 pt-0.5">
                      <span>
                        {edu.institution}
                        {edu.university ? ` — ${edu.university}` : ""}
                        {edu.grade ? ` (${edu.grade})` : ""}
                      </span>
                      <span className="font-bold text-neutral-950 shrink-0">
                        {edu.startYear}
                        {edu.startYear ? "-" : ""}
                        {edu.endYear || "Present"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* WORK EXPERIENCE (বর্গাকার স্কোয়ার-ডট টাইমলাইন সহ ছবির মতো) */}
          {visibility.experience && data.experience.length > 0 && (
            <section>
              <h2 className={rightHeadingClass}>Work Experience</h2>
              <div className="relative pl-5 border-l border-neutral-900 space-y-4">
                {data.experience.map((exp) => (
                  <div key={exp.id} className="relative space-y-1">
                    <span className="absolute left-[-24.5px] top-0.5 h-2 w-2 bg-[#EAEAEA] border-[1.5px] border-neutral-950" />
                    <h3 className="text-[11.5px] font-bold text-neutral-950">
                      {exp.designation || exp.company}
                    </h3>
                    <p className="text-[10.5px] font-mono font-bold text-neutral-900">
                      {exp.company} • {exp.startDate}
                      {(exp.startDate || exp.isCurrent) && " - "}
                      {exp.isCurrent ? "Present" : exp.endDate}
                    </p>
                    {exp.responsibilities && (
                      <p className="text-[10.5px] font-mono text-neutral-600 leading-relaxed whitespace-pre-line pt-0.5">
                        {exp.responsibilities}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* PROJECTS */}
          {visibility.projects && data.projects.length > 0 && (
            <section>
              <h2 className={rightHeadingClass}>Projects</h2>
              <div className="relative pl-5 border-l border-neutral-900 space-y-3.5">
                {data.projects.map((proj) => (
                  <div key={proj.id} className="relative space-y-0.5">
                    <span className="absolute left-[-24.5px] top-0.5 h-2 w-2 bg-[#EAEAEA] border-[1.5px] border-neutral-950" />
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-[11.5px] font-bold text-neutral-950">
                        {proj.title}
                      </h3>
                      {proj.projectUrl && (
                        <span className="text-[9.5px] font-mono text-neutral-600">
                          {proj.projectUrl.replace(/^https?:\/\//, "")}
                        </span>
                      )}
                    </div>
                    {proj.technologies && (
                      <p className="text-[10px] font-mono font-semibold text-neutral-700">
                        [{proj.technologies}]
                      </p>
                    )}
                    {proj.description && (
                      <p className="text-[10.5px] font-mono text-neutral-600 leading-relaxed">
                        {proj.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* CERTIFICATIONS & ACHIEVEMENTS */}
          {((visibility.certifications && data.certifications.length > 0) ||
            (visibility.achievements && data.achievements.length > 0)) && (
            <section>
              <h2 className={rightHeadingClass}>Certifications &amp; Awards</h2>
              <div className="space-y-1.5 text-[10.5px] font-mono">
                {visibility.certifications &&
                  data.certifications.map((cert) => (
                    <div
                      key={cert.id}
                      className="flex items-baseline justify-between gap-2"
                    >
                      <span>
                        <strong className="text-neutral-950">
                          {cert.title}
                        </strong>
                        {cert.issuer ? ` — ${cert.issuer}` : ""}
                      </span>
                      {cert.date && (
                        <span className="text-[9.5px] text-neutral-600">
                          {cert.date}
                        </span>
                      )}
                    </div>
                  ))}
                {visibility.achievements &&
                  data.achievements.map((ach) => (
                    <div
                      key={ach.id}
                      className="flex items-baseline justify-between gap-2"
                    >
                      <span>
                        <strong className="text-neutral-950">
                          {ach.title}
                        </strong>
                        {ach.issuer ? ` — ${ach.issuer}` : ""}
                      </span>
                      {ach.date && (
                        <span className="text-[9.5px] text-neutral-600">
                          {ach.date}
                        </span>
                      )}
                    </div>
                  ))}
              </div>
            </section>
          )}

          {/* REFERENCES */}
          {visibility.references && data.references.length > 0 && (
            <section>
              <h2 className={rightHeadingClass}>References</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[10.5px] font-mono">
                {data.references.map((ref) => (
                  <div
                    key={ref.id}
                    className="p-2.5 bg-white border border-neutral-950 space-y-0.5"
                  >
                    <p className="font-bold text-neutral-950">{ref.name}</p>
                    {ref.designation && (
                      <p className="text-neutral-700">{ref.designation}</p>
                    )}
                    {ref.contact && (
                      <p className="text-[9.5px] text-neutral-600">
                        {ref.contact}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* CUSTOM SECTION */}
          {visibility.customSection && data.customSectionContent.trim() && (
            <section>
              <h2 className={rightHeadingClass}>
                {data.customSectionTitle || "Additional Information"}
              </h2>
              <p className="text-[10.5px] font-mono text-neutral-700 leading-relaxed whitespace-pre-line">
                {data.customSectionContent}
              </p>
            </section>
          )}
        </main>
      </div>

      <style jsx>{`
        #cv-printable-area::after {
          content: "${visibility.declaration && data.declarationText.trim()
            ? `Declaration: ${data.declarationText.replace(/"/g, '\\"').replace(/\n/g, " ")}\\A`
            : ""}Generated via SutraNet ${data.kagazId
            ? `• ID: ${data.kagazId}  |  Verify at sutranet.in/p/${data.kagazId}`
            : "• Connected Digital Identity Network"}";
          display: block;
          white-space: pre-line;
          margin-top: auto;
          padding-top: 10px;
          border-top: 1px solid #a3a3a3;
          font-family: monospace;
          font-size: 9.5px;
          line-height: 1.55;
          color: #525252;
          text-align: center;
        }
      `}</style>
    </div>
  );
}
