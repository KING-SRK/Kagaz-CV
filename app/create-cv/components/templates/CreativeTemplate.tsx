// app/create-cv/components/templates/CreativeTemplate.tsx
"use client";

import {
  Phone,
  Mail,
  MapPin,
  Globe,
  User,
  Briefcase,
  GraduationCap,
  Wrench,
  FolderGit2,
  Award,
  Star,
  MessageSquare,
  Languages,
  ShieldCheck,
} from "lucide-react";
import { CvData } from "../../types";
import { getResolvedCvData } from "../CvPreview";

interface Props {
  rawData: CvData;
}

// ডান কলামের সেকশন হেডার (নীল ওয়েভ রিবন + গোল ডার্ক-ব্লু আইকন ব্যাজ)
function OceanRibbonHeader({
  icon,
  title,
}: {
  icon: React.ReactNode;
  title: string;
}) {
  return (
    <div className="flex items-center gap-3 mb-3 -ml-6 sm:-ml-7">
      <div className="h-7 w-14 bg-[#0E86D4] rounded-r-full flex items-center justify-end pr-0.5 shrink-0 shadow-2xs">
        <div className="h-6.5 w-6.5 rounded-full bg-[#0D3B55] text-white border-[1.5px] border-white flex items-center justify-center">
          {icon}
        </div>
      </div>
      <h2 className="text-[13px] font-extrabold uppercase tracking-wider text-[#0D3B55]">
        {title}
      </h2>
    </div>
  );
}

export default function CreativeTemplate({ rawData }: Props) {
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

  return (
    <div
      id="cv-printable-area"
      className="relative bg-white text-neutral-900 font-sans w-full min-h-[297mm] shadow-lg border border-neutral-300 flex flex-col overflow-hidden print:w-full print:max-w-none print:min-h-[270mm] print:shadow-none print:border-none"
    >
      {!hasAnyInput && (
        <div className="m-3 mb-0 px-3 py-1 bg-sky-50 border border-sky-200 text-sky-900 text-[10px] font-mono uppercase tracking-wider flex items-center justify-between rounded-xs z-30 print:hidden">
          <span>Ocean Wave Preview</span>
          <span>Type in any field on the left to update live</span>
        </div>
      )}

      {/* ==================== TOP DOUBLE-WAVE NAVY & CYAN HEADER ==================== */}
      <div className="relative shrink-0">
        {/* নিচের উজ্জ্বল সায়ান-ব্লু ওয়েভ লেয়ার */}
        <div className="bg-[#0E86D4] pb-3.5 rounded-bl-[72px] rounded-br-[36px] shadow-xs">
          {/* ওপরের প্রধান গাঢ় নেভি-ব্লু ওয়েভ লেয়ার */}
          <div className="bg-[#0D3B55] text-white px-7 sm:px-9 pt-7 pb-8 rounded-bl-[68px] rounded-br-[42px] flex items-center justify-between gap-5">
            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-[32px] font-extrabold uppercase tracking-tight text-white leading-tight wrap-break-word">
                  {data.fullName}
                </h1>
                {visibility.sutraNetBadge && data.kagazId && (
                  <a
                    href={`/p/${data.kagazId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-white/10 border border-white/20 text-sky-100 text-[9.5px] font-mono rounded-full hover:bg-white/20 transition-colors"
                  >
                    {data.isVerified && (
                      <ShieldCheck className="h-3 w-3 text-emerald-300" />
                    )}
                    <span>ID: {data.kagazId}</span>
                  </a>
                )}
              </div>

              {data.title && (
                <p className="text-xs sm:text-sm font-medium uppercase tracking-[0.15em] text-sky-200 wrap-break-word">
                  {data.title}
                </p>
              )}
            </div>

            {/* ডান কোণায় বড় সাদা বর্ডারযুক্ত গোল (Circle) প্রোফাইল ছবি */}
            {visibility.photo && (
              <div className="shrink-0 -mb-12 relative z-20">
                <div className="h-28 w-28 sm:h-32 sm:w-32 rounded-full border-[5px] border-white shadow-lg overflow-hidden bg-[#0D3B55] flex items-center justify-center">
                  {data.avatarUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={data.avatarUrl}
                      alt={data.fullName || "Profile"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-3xl font-extrabold text-white">
                      {(data.fullName || "U").charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ==================== MAIN TWO-COLUMN CURVED BODY ==================== */}
      <div className="grid grid-cols-12 flex-1 min-w-0 pt-4">
        {/* LEFT CURVED NAVY SIDEBAR (4.5 / 5 COLS) */}
        <aside className="col-span-5 min-w-0 flex flex-col">
          <div className="flex-1 bg-[#0D3B55] text-white rounded-tr-[56px] pt-7 pb-8 px-5 sm:px-6 space-y-5 shadow-inner">
            {/* CONTACT */}
            {hasContact && (
              <section className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-7 rounded-full border border-white/80 flex items-center justify-center shrink-0">
                    <MessageSquare className="h-3.5 w-3.5 text-white" />
                  </div>
                  <h2 className="text-[13px] font-bold uppercase tracking-wider text-white">
                    Contact
                  </h2>
                </div>

                <div className="space-y-2.5 text-[10.5px] text-sky-100 wrap-break-word">
                  {data.phone && (
                    <div className="flex items-start gap-2.5">
                      <span className="h-5 w-5 rounded-full bg-[#0E86D4] text-white flex items-center justify-center shrink-0 mt-0.5">
                        <Phone className="h-2.5 w-2.5" />
                      </span>
                      <div>
                        <p className="font-bold text-white text-[10px]">
                          Phone:
                        </p>
                        <p>{data.phone}</p>
                      </div>
                    </div>
                  )}

                  {data.email && (
                    <div className="flex items-start gap-2.5">
                      <span className="h-5 w-5 rounded-full bg-[#0E86D4] text-white flex items-center justify-center shrink-0 mt-0.5">
                        <Mail className="h-2.5 w-2.5" />
                      </span>
                      <div>
                        <p className="font-bold text-white text-[10px]">
                          Email:
                        </p>
                        <p>{data.email}</p>
                      </div>
                    </div>
                  )}

                  {data.location && (
                    <div className="flex items-start gap-2.5">
                      <span className="h-5 w-5 rounded-full bg-[#0E86D4] text-white flex items-center justify-center shrink-0 mt-0.5">
                        <MapPin className="h-2.5 w-2.5" />
                      </span>
                      <div>
                        <p className="font-bold text-white text-[10px]">
                          Address:
                        </p>
                        <p>{data.location}</p>
                      </div>
                    </div>
                  )}

                  {visibility.socialLinks &&
                    data.socialLinks.map((link) => (
                      <div key={link.id} className="flex items-start gap-2.5">
                        <span className="h-5 w-5 rounded-full bg-[#0E86D4] text-white flex items-center justify-center shrink-0 mt-0.5">
                          <Globe className="h-2.5 w-2.5" />
                        </span>
                        <div>
                          <p className="font-bold text-white text-[10px]">
                            {link.platform}:
                          </p>
                          <p>{link.url.replace(/^https?:\/\//, "")}</p>
                        </div>
                      </div>
                    ))}
                </div>
              </section>
            )}

            {/* SKILLS (স্টার রেটিং সহ ছবির মতো) */}
            {visibility.skills && data.skills.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-7 rounded-full border border-white/80 flex items-center justify-center shrink-0">
                    <Wrench className="h-3.5 w-3.5 text-white" />
                  </div>
                  <h2 className="text-[13px] font-bold uppercase tracking-wider text-white">
                    Skills
                  </h2>
                </div>

                <div className="space-y-2 text-[10.5px]">
                  {data.skills.map((skill, idx) => (
                    <div
                      key={`${skill}-${idx}`}
                      className="flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#0E86D4] shrink-0" />
                        <span className="uppercase tracking-wide text-white truncate">
                          {skill}
                        </span>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0 text-white">
                        <Star className="h-2.5 w-2.5 fill-white text-white" />
                        <Star className="h-2.5 w-2.5 fill-white text-white" />
                        <Star className="h-2.5 w-2.5 fill-white text-white" />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* LANGUAGE (গোল সাদা ব্যাজে ভাষার শর্ট কোড সহ) */}
            {visibility.languages && data.languages.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-7 rounded-full border border-white/80 flex items-center justify-center shrink-0">
                    <Languages className="h-3.5 w-3.5 text-white" />
                  </div>
                  <h2 className="text-[13px] font-bold uppercase tracking-wider text-white">
                    Language
                  </h2>
                </div>

                <div className="flex flex-wrap gap-3 pt-0.5">
                  {data.languages.map((lang, idx) => {
                    const shortCode = lang.trim().slice(0, 2).toUpperCase();
                    return (
                      <div
                        key={`${lang}-${idx}`}
                        className="flex flex-col items-center gap-1"
                      >
                        <div className="h-10 w-10 rounded-full bg-white text-[#0D3B55] border-2 border-[#0E86D4] flex items-center justify-center text-[11px] font-extrabold tracking-wider shadow-xs">
                          {shortCode}
                        </div>
                        <span className="text-[9.5px] font-bold uppercase tracking-wide text-sky-100">
                          {lang}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* HOBBIES & PERSONAL DETAILS */}
            {((visibility.hobbies && data.hobbies.length > 0) ||
              (visibility.personalDetails && hasPersonal)) && (
              <section className="space-y-2.5 pt-2 border-t border-white/15 text-[10.5px] text-sky-100">
                {visibility.hobbies && data.hobbies.length > 0 && (
                  <div>
                    <h3 className="text-[10.5px] font-bold uppercase tracking-wider text-[#38BDF8] mb-1">
                      Interests
                    </h3>
                    <p>{data.hobbies.join(" • ")}</p>
                  </div>
                )}

                {visibility.personalDetails && hasPersonal && (
                  <div className="space-y-0.5 text-[10px]">
                    <h3 className="text-[10.5px] font-bold uppercase tracking-wider text-[#38BDF8] mb-1">
                      Personal Info
                    </h3>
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
              </section>
            )}
          </div>
        </aside>

        {/* RIGHT WHITE MAIN COLUMN (7 COLS) */}
        <main className="col-span-7 min-w-0 bg-white pt-6 pb-6 px-6 sm:px-7 flex flex-col justify-between">
          <div className="space-y-5">
            {/* ABOUT ME */}
            {((visibility.summary && data.summary.trim()) ||
              (visibility.objective && data.objective.trim())) && (
              <section>
                <OceanRibbonHeader
                  icon={<User className="h-3.5 w-3.5" />}
                  title="About Me"
                />
                <p className="text-[11px] text-neutral-600 leading-relaxed whitespace-pre-line">
                  {data.summary.trim() ? data.summary : data.objective}
                </p>
              </section>
            )}

            {/* EXPERIENCE */}
            {visibility.experience && data.experience.length > 0 && (
              <section>
                <OceanRibbonHeader
                  icon={<Briefcase className="h-3.5 w-3.5" />}
                  title="Experience"
                />

                <div className="space-y-3">
                  {data.experience.map((exp) => (
                    <div key={exp.id} className="space-y-0.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-xs font-extrabold uppercase text-neutral-900">
                          {exp.company}
                        </h3>
                        <span className="text-[10px] font-bold uppercase text-neutral-700">
                          {exp.startDate}
                          {(exp.startDate || exp.isCurrent) && "-"}
                          {exp.isCurrent ? "Present" : exp.endDate}
                        </span>
                      </div>
                      <p className="text-[10.5px] font-bold uppercase text-[#0E86D4]">
                        {exp.designation}
                        {exp.employmentType ? ` • ${exp.employmentType}` : ""}
                      </p>
                      {exp.responsibilities && (
                        <p className="text-[11px] text-neutral-600 leading-relaxed whitespace-pre-line pt-0.5">
                          {exp.responsibilities}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* EDUCATION */}
            {visibility.education && data.education.length > 0 && (
              <section>
                <OceanRibbonHeader
                  icon={<GraduationCap className="h-3.5 w-3.5" />}
                  title="Education"
                />

                <div className="space-y-3">
                  {data.education.map((edu) => (
                    <div key={edu.id} className="space-y-0.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-xs font-extrabold uppercase text-neutral-900">
                          {edu.institution}
                        </h3>
                        <span className="text-[10px] font-bold uppercase text-neutral-700">
                          {edu.startYear}
                          {edu.startYear ? "-" : ""}
                          {edu.endYear || "Present"}
                        </span>
                      </div>
                      <p className="text-[10.5px] font-bold uppercase text-[#0E86D4]">
                        {edu.degree}
                        {edu.grade ? ` • ${edu.grade}` : ""}
                      </p>
                      {edu.university && (
                        <p className="text-[11px] text-neutral-600">
                          {edu.university}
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
                <OceanRibbonHeader
                  icon={<FolderGit2 className="h-3.5 w-3.5" />}
                  title="Projects"
                />

                <div className="space-y-2.5">
                  {data.projects.map((proj) => (
                    <div key={proj.id} className="space-y-0.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-1">
                        <h3 className="text-xs font-extrabold uppercase text-neutral-900">
                          {proj.title}
                        </h3>
                        {proj.projectUrl && (
                          <span className="text-[9.5px] font-mono text-neutral-500">
                            {proj.projectUrl.replace(/^https?:\/\//, "")}
                          </span>
                        )}
                      </div>
                      {proj.technologies && (
                        <p className="text-[10px] font-bold text-[#0E86D4]">
                          {proj.technologies}
                        </p>
                      )}
                      {proj.description && (
                        <p className="text-[11px] text-neutral-600 leading-relaxed">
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
                <OceanRibbonHeader
                  icon={<Award className="h-3.5 w-3.5" />}
                  title="Certifications & Awards"
                />

                <div className="space-y-1 text-[11px]">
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
              <section className="space-y-1">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#0D3B55] border-b border-neutral-200 pb-1">
                  {data.customSectionTitle || "Additional Information"}
                </h2>
                <p className="text-[11px] text-neutral-600 leading-relaxed whitespace-pre-line">
                  {data.customSectionContent}
                </p>
              </section>
            )}
          </div>

          {/* নিচের ডান কোণায় নীল ওয়েভ অ্যাকসেন্ট স্ট্রিপ */}
          <div className="mt-6 -mr-6 sm:-mr-7 h-3 bg-linear-to-r from-[#0E86D4] to-[#0D3B55] rounded-tl-full" />
        </main>
      </div>
    </div>
  );
}
