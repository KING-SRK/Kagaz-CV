// app/create-cv/components/templates/ExecutiveTemplate.tsx
"use client";

import {
  Phone,
  Mail,
  MapPin,
  Globe,
  User,
  Briefcase,
  GraduationCap,
  Users,
  Wrench,
  FolderGit2,
  Award,
  ShieldCheck,
} from "lucide-react";
import { CvData } from "../../types";
import { getResolvedCvData } from "../CvPreview";

interface Props {
  rawData: CvData;
}

export default function ExecutiveTemplate({ rawData }: Props) {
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
    data.email ||
    data.phone ||
    data.location ||
    (visibility.socialLinks && data.socialLinks.length > 0),
  );

  const hasPersonal = Boolean(
    data.personalDetails.dob ||
    data.personalDetails.gender ||
    data.personalDetails.nationality ||
    data.personalDetails.noticePeriod,
  );

  // নামের শেষ শব্দটি গোল্ডেন কালারে হাইলাইট করার জন্য ভাগ করা হচ্ছে
  const nameParts = (data.fullName || "Your Name").trim().split(/\s+/);
  const lastName = nameParts.length > 1 ? nameParts.pop() : "";
  const firstName = nameParts.join(" ");

  return (
    <div
      id="cv-printable-area"
      className="relative bg-white text-neutral-900 font-sans w-full min-h-[297mm] shadow-lg border border-neutral-300 flex flex-col overflow-hidden print:w-full print:max-w-none print:min-h-[270mm] print:shadow-none print:border-none"
    >
      {!hasAnyInput && (
        <div className="m-3 mb-0 px-3 py-1 bg-amber-50 border border-amber-300 text-amber-900 text-[10px] font-mono uppercase tracking-wider flex items-center justify-between rounded-xs z-20 print:hidden">
          <span>Executive Amber Preview</span>
          <span>Type in any field on the left to update live</span>
        </div>
      )}

      {/* MAIN TWO-COLUMN GRID */}
      <div className="grid grid-cols-12 flex-1 min-w-0">
        {/* ==================== LEFT DARK SIDEBAR ==================== */}
        <div className="col-span-4 min-w-0 bg-[#262626] text-white relative flex flex-col pb-8">
          {/* ওপরের তেরছা গোল্ডেন কর্নার শেপ */}
          <div
            className="absolute top-0 left-0 w-full h-44 bg-[#F59E0B] pointer-events-none"
            style={{
              clipPath: "polygon(0 0, 100% 0, 0 100%)",
            }}
          />

          {/* প্রোফাইল ছবি (সাদা বর্ডারযুক্ত গোল ফ্রেম) */}
          <div className="relative z-10 pt-8 pb-5 px-4 flex flex-col items-center">
            {visibility.photo && data.avatarUrl ? (
              <div className="h-28 w-28 rounded-full border-4 border-white shadow-md overflow-hidden bg-neutral-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={data.avatarUrl}
                  alt={data.fullName || "Profile"}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="h-24 w-24 rounded-full border-4 border-white/90 shadow-md bg-neutral-800 flex items-center justify-center text-2xl font-bold text-[#F59E0B]">
                {(data.fullName || "U").charAt(0).toUpperCase()}
              </div>
            )}

            {visibility.sutraNetBadge && data.kagazId && (
              <a
                href={`/p/${data.kagazId}`}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1 px-2.5 py-0.5 bg-neutral-900/90 border border-neutral-700 text-[#F59E0B] text-[9.5px] font-mono rounded-full hover:bg-black transition-colors"
              >
                {data.isVerified && (
                  <ShieldCheck className="h-3 w-3 text-emerald-400" />
                )}
                <span>ID: {data.kagazId}</span>
              </a>
            )}
          </div>

          {/* বাম পাশের টাইমলাইন কন্টেন্ট */}
          <div className="relative z-10 px-4 sm:px-5 flex-1">
            {/* বাম পাশের ভার্টিক্যাল টাইমলাইন লাইন */}
            <div className="relative pl-5 border-l border-neutral-600 space-y-5">
              {/* CONTACT ME */}
              {hasContact && (
                <div className="relative">
                  {/* অ্যাম্বার পিল মার্কার */}
                  <span className="absolute left-[-23.5px] top-0.5 w-1.5 h-4 rounded-full bg-[#F59E0B]" />
                  <div className="flex items-center gap-1.5 mb-2.5">
                    <span className="h-4 w-4 rounded-full bg-white text-neutral-900 flex items-center justify-center shrink-0">
                      <User className="h-2.5 w-2.5" />
                    </span>
                    <h2 className="text-[11px] font-bold uppercase tracking-wider text-white">
                      Contact Me
                    </h2>
                  </div>

                  <div className="space-y-2 text-[10.5px] text-neutral-300 wrap-break-word">
                    {data.phone && (
                      <div className="flex items-start gap-2 relative">
                        <span className="absolute left-[-22.5px] top-1.5 h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                        <Phone className="h-3 w-3 text-[#F59E0B] shrink-0 mt-0.5" />
                        <span>{data.phone}</span>
                      </div>
                    )}
                    {data.email && (
                      <div className="flex items-start gap-2 relative">
                        <span className="absolute left-[-22.5px] top-1.5 h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                        <Mail className="h-3 w-3 text-[#F59E0B] shrink-0 mt-0.5" />
                        <span>{data.email}</span>
                      </div>
                    )}
                    {data.location && (
                      <div className="flex items-start gap-2 relative">
                        <span className="absolute left-[-22.5px] top-1.5 h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                        <MapPin className="h-3 w-3 text-[#F59E0B] shrink-0 mt-0.5" />
                        <span>{data.location}</span>
                      </div>
                    )}
                    {visibility.socialLinks &&
                      data.socialLinks.map((link) => (
                        <div
                          key={link.id}
                          className="flex items-start gap-2 relative"
                        >
                          <span className="absolute left-[-22.5px] top-1.5 h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                          <Globe className="h-3 w-3 text-[#F59E0B] shrink-0 mt-0.5" />
                          <span>{link.url.replace(/^https?:\/\//, "")}</span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* EDUCATION (বাম সাইডবারে ছবির মতো) */}
              {visibility.education && data.education.length > 0 && (
                <div className="relative pt-2 border-t border-dashed border-neutral-600">
                  <span className="absolute left-[-23.5px] top-2.5 w-1.5 h-4 rounded-full bg-[#F59E0B]" />
                  <div className="flex items-center gap-1.5 mb-2.5">
                    <span className="h-4 w-4 rounded-full bg-white text-neutral-900 flex items-center justify-center shrink-0">
                      <GraduationCap className="h-2.5 w-2.5" />
                    </span>
                    <h2 className="text-[11px] font-bold uppercase tracking-wider text-white">
                      Education
                    </h2>
                  </div>

                  <div className="space-y-2.5">
                    {data.education.map((edu) => (
                      <div key={edu.id} className="relative space-y-0.5">
                        <span className="absolute left-[-22.5px] top-1.5 h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                        <h3 className="text-[10.5px] font-bold uppercase text-white leading-snug">
                          {edu.institution}
                        </h3>
                        <p className="text-[10px] text-neutral-300">
                          {edu.degree}
                          {edu.grade ? ` (${edu.grade})` : ""}
                        </p>
                        <p className="text-[9.5px] font-mono text-[#F59E0B]">
                          {edu.startYear}
                          {edu.startYear ? " - " : ""}
                          {edu.endYear || "Present"}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* REFERENCES */}
              {visibility.references && data.references.length > 0 && (
                <div className="relative pt-2 border-t border-dashed border-neutral-600">
                  <span className="absolute left-[-23.5px] top-2.5 w-1.5 h-4 rounded-full bg-[#F59E0B]" />
                  <div className="flex items-center gap-1.5 mb-2.5">
                    <span className="h-4 w-4 rounded-full bg-white text-neutral-900 flex items-center justify-center shrink-0">
                      <Users className="h-2.5 w-2.5" />
                    </span>
                    <h2 className="text-[11px] font-bold uppercase tracking-wider text-white">
                      References
                    </h2>
                  </div>

                  <div className="space-y-2.5 text-[10px]">
                    {data.references.map((ref) => (
                      <div key={ref.id} className="relative space-y-0.5">
                        <span className="absolute left-[-22.5px] top-1.5 h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                        <p className="font-bold uppercase text-white">
                          {ref.name}
                        </p>
                        {ref.designation && (
                          <p className="text-neutral-300">{ref.designation}</p>
                        )}
                        {ref.contact && (
                          <p className="text-neutral-400 font-mono text-[9.5px]">
                            {ref.contact}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* LANGUAGES & HOBBIES */}
              {((visibility.languages && data.languages.length > 0) ||
                (visibility.hobbies && data.hobbies.length > 0)) && (
                <div className="relative pt-2 border-t border-dashed border-neutral-600 space-y-2.5">
                  <span className="absolute left-[-23.5px] top-2.5 w-1.5 h-4 rounded-full bg-[#F59E0B]" />
                  {visibility.languages && data.languages.length > 0 && (
                    <div>
                      <h2 className="text-[10.5px] font-bold uppercase tracking-wider text-white mb-1">
                        Languages
                      </h2>
                      <p className="text-[10px] text-neutral-300 leading-relaxed">
                        {data.languages.join(" • ")}
                      </p>
                    </div>
                  )}

                  {visibility.hobbies && data.hobbies.length > 0 && (
                    <div>
                      <h2 className="text-[10.5px] font-bold uppercase tracking-wider text-white mb-1">
                        Interests
                      </h2>
                      <p className="text-[10px] text-neutral-300 leading-relaxed">
                        {data.hobbies.join(" • ")}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* PERSONAL DETAILS */}
              {visibility.personalDetails && hasPersonal && (
                <div className="relative pt-2 border-t border-dashed border-neutral-600">
                  <span className="absolute left-[-23.5px] top-2.5 w-1.5 h-4 rounded-full bg-[#F59E0B]" />
                  <h2 className="text-[10.5px] font-bold uppercase tracking-wider text-white mb-1.5">
                    Personal Info
                  </h2>
                  <div className="space-y-1 text-[10px] text-neutral-300">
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
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ==================== RIGHT WHITE MAIN COLUMN ==================== */}
        <div className="col-span-8 min-w-0 bg-white relative flex flex-col pt-7 pb-10">
          {/* ডান পাশের লম্বা ভার্টিক্যাল টাইমলাইন লাইন */}
          <div className="relative ml-7 pl-6 pr-6 sm:pr-8 border-l border-neutral-300 flex-1 space-y-5">
            {/* NAME & TITLE BANNER BLOCK */}
            <div className="relative -ml-6 pl-6 py-4 bg-neutral-100/90 rounded-r-xs">
              {/* নামের পাশে লম্বা অ্যাম্বার পিল */}
              <span className="absolute left-[-3.5px] top-3 bottom-3 w-1.5 rounded-full bg-[#F59E0B]" />
              <h1 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-neutral-900 wrap-break-word">
                {firstName}{" "}
                {lastName && <span className="text-[#F59E0B]">{lastName}</span>}
              </h1>
              {data.title && (
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500 mt-1 wrap-break-word">
                  {data.title}
                </p>
              )}
            </div>

            {/* ABOUT ME / SUMMARY / OBJECTIVE */}
            {((visibility.summary && data.summary.trim()) ||
              (visibility.objective && data.objective.trim())) && (
              <section className="relative">
                <span className="absolute left-[-27.5px] top-0.5 w-1.5 h-4 rounded-full bg-[#F59E0B]" />
                <div className="flex items-center gap-2 mb-2">
                  <span className="h-4 w-4 rounded-full bg-[#F59E0B] text-white flex items-center justify-center shrink-0">
                    <User className="h-2.5 w-2.5" />
                  </span>
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-neutral-900">
                    About Me
                  </h2>
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed whitespace-pre-line">
                  {data.summary.trim() ? data.summary : data.objective}
                </p>
              </section>
            )}

            {/* WORK EXPERIENCE */}
            {visibility.experience && data.experience.length > 0 && (
              <section className="relative pt-1">
                <span className="absolute left-[-27.5px] top-1.5 w-1.5 h-4 rounded-full bg-[#F59E0B]" />
                <div className="flex items-center gap-2 mb-3">
                  <span className="h-4 w-4 rounded-full bg-[#F59E0B] text-white flex items-center justify-center shrink-0">
                    <Briefcase className="h-2.5 w-2.5" />
                  </span>
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-neutral-900">
                    Job Experience
                  </h2>
                </div>

                <div className="space-y-3.5">
                  {data.experience.map((exp) => (
                    <div key={exp.id} className="relative space-y-0.5">
                      {/* প্রতিটি কাজের পাশে ছোট অ্যাম্বার ডট */}
                      <span className="absolute -left-6.75 top-1.5 h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-xs font-extrabold uppercase text-neutral-900">
                          {exp.designation || exp.company}
                        </h3>
                        <span className="text-[10.5px] font-mono font-semibold text-neutral-600">
                          {exp.startDate}
                          {(exp.startDate || exp.isCurrent) && " - "}
                          {exp.isCurrent ? "Present" : exp.endDate}
                        </span>
                      </div>
                      <p className="text-[11px] italic text-neutral-500">
                        {exp.company}
                        {exp.employmentType ? ` / ${exp.employmentType}` : ""}
                      </p>
                      {exp.responsibilities && (
                        <p className="text-xs text-neutral-600 leading-relaxed whitespace-pre-line pt-0.5">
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
              <section className="relative pt-1">
                <span className="absolute left-[-27.5px] top-1.5 w-1.5 h-4 rounded-full bg-[#F59E0B]" />
                <div className="flex items-center gap-2 mb-3">
                  <span className="h-4 w-4 rounded-full bg-[#F59E0B] text-white flex items-center justify-center shrink-0">
                    <FolderGit2 className="h-2.5 w-2.5" />
                  </span>
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-neutral-900">
                    Key Projects
                  </h2>
                </div>

                <div className="space-y-3">
                  {data.projects.map((proj) => (
                    <div key={proj.id} className="relative space-y-0.5">
                      <span className="absolute -left-6.75 top-1.5 h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-xs font-extrabold uppercase text-neutral-900">
                          {proj.title}
                        </h3>
                        {proj.projectUrl && (
                          <span className="text-[10px] font-mono text-neutral-500">
                            {proj.projectUrl.replace(/^https?:\/\//, "")}
                          </span>
                        )}
                      </div>
                      {proj.technologies && (
                        <p className="text-[10.5px] font-mono text-[#D97706]">
                          {proj.technologies}
                        </p>
                      )}
                      {proj.description && (
                        <p className="text-xs text-neutral-600 leading-relaxed">
                          {proj.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* SKILLS (২-কলাম গ্রিডে প্রগ্রেস বার স্টাইলে) */}
            {visibility.skills && data.skills.length > 0 && (
              <section className="relative pt-1">
                <span className="absolute left-[-27.5px] top-1.5 w-1.5 h-4 rounded-full bg-[#F59E0B]" />
                <div className="flex items-center gap-2 mb-3">
                  <span className="h-4 w-4 rounded-full bg-[#F59E0B] text-white flex items-center justify-center shrink-0">
                    <Wrench className="h-2.5 w-2.5" />
                  </span>
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-neutral-900">
                    Skills
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-x-5 gap-y-2">
                  {data.skills.map((skill, idx) => (
                    <div
                      key={`${skill}-${idx}`}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="text-[11px] font-semibold text-neutral-800 truncate">
                        {skill}
                      </span>
                      <div className="w-16 h-1.5 bg-neutral-200 rounded-full overflow-hidden shrink-0">
                        <div className="h-full w-4/5 bg-[#F59E0B] rounded-full" />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* CERTIFICATIONS & ACHIEVEMENTS */}
            {((visibility.certifications && data.certifications.length > 0) ||
              (visibility.achievements && data.achievements.length > 0)) && (
              <section className="relative pt-1">
                <span className="absolute left-[-27.5px] top-1.5 w-1.5 h-4 rounded-full bg-[#F59E0B]" />
                <div className="flex items-center gap-2 mb-2.5">
                  <span className="h-4 w-4 rounded-full bg-[#F59E0B] text-white flex items-center justify-center shrink-0">
                    <Award className="h-2.5 w-2.5" />
                  </span>
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-neutral-900">
                    Certifications &amp; Awards
                  </h2>
                </div>

                <div className="space-y-1.5 text-xs">
                  {visibility.certifications &&
                    data.certifications.map((cert) => (
                      <div
                        key={cert.id}
                        className="flex items-baseline justify-between gap-2"
                      >
                        <span>
                          <strong className="text-neutral-900">
                            {cert.title}
                          </strong>
                          {cert.issuer ? ` — ${cert.issuer}` : ""}
                        </span>
                        {cert.date && (
                          <span className="text-[10px] font-mono text-neutral-500">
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
                          <strong className="text-neutral-900">
                            {ach.title}
                          </strong>
                          {ach.issuer ? ` — ${ach.issuer}` : ""}
                        </span>
                        {ach.date && (
                          <span className="text-[10px] font-mono text-neutral-500">
                            {ach.date}
                          </span>
                        )}
                      </div>
                    ))}
                </div>
              </section>
            )}

            {/* CUSTOM SECTION */}
            {visibility.customSection && data.customSectionContent.trim() && (
              <section className="relative pt-1">
                <span className="absolute left-[-27.5px] top-1.5 w-1.5 h-4 rounded-full bg-[#F59E0B]" />
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-neutral-900 mb-1.5">
                  {data.customSectionTitle || "Additional Information"}
                </h2>
                <p className="text-xs text-neutral-600 leading-relaxed whitespace-pre-line">
                  {data.customSectionContent}
                </p>
              </section>
            )}
          </div>

          {/* নিচের ডান কোণায় ছোট গোল্ডেন ট্রায়াঙ্গেল কর্নার */}
          <div
            className="absolute bottom-0 right-0 w-16 h-16 bg-[#F59E0B] pointer-events-none"
            style={{
              clipPath: "polygon(100% 0, 0 100%, 100% 100%)",
            }}
          />
        </div>
      </div>
    </div>
  );
}
