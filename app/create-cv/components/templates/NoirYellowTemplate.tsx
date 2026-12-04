// app/create-cv/components/templates/NoirYellowTemplate.tsx
"use client";

import { ShieldCheck } from "lucide-react";
import { CvData } from "../../types";
import { getResolvedCvData } from "../CvPreview";

interface Props {
  rawData: CvData;
}

export default function NoirYellowTemplate({ rawData }: Props) {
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
    data.phone ||
    data.email ||
    data.location ||
    (visibility.socialLinks && data.socialLinks.length > 0),
  );

  const hasPersonal = Boolean(
    data.personalDetails.dob ||
    data.personalDetails.gender ||
    data.personalDetails.nationality ||
    data.personalDetails.noticePeriod,
  );

  // ছবির মতো নামকে ২ লাইনে ভাগ করা (প্রথম অংশ Bold, পরের অংশ Light)
  const nameWords = (data.fullName || "Your Name").trim().split(/\s+/);
  const firstLineName = nameWords[0] || "";
  const secondLineName = nameWords.slice(1).join(" ");

  const yellowPillHeading =
    "inline-block bg-[#FACC15] text-neutral-950 text-[10.5px] font-extrabold uppercase tracking-wider px-3 py-0.5 rounded-xs mb-2.5";

  return (
    <div
      id="cv-printable-area"
      className="relative bg-white text-neutral-900 font-sans w-full min-h-[297mm] shadow-lg border border-neutral-300 flex flex-col overflow-hidden print:w-full print:max-w-none print:min-h-[270mm] print:shadow-none print:border-none"
    >
      {!hasAnyInput && (
        <div className="m-3 mb-0 px-3 py-1 bg-yellow-50 border border-yellow-300 text-yellow-900 text-[10px] font-mono uppercase tracking-wider flex items-center justify-between rounded-xs print:hidden">
          <span>Noir &amp; Yellow Editorial Preview</span>
          <span>Type in any field on the left to update live</span>
        </div>
      )}

      {/* MAIN TWO-COLUMN GRID */}
      <div className="grid grid-cols-12 flex-1 min-w-0">
        {/* ==================== LEFT DARK COLUMN (4.5 / 5 COLS) ==================== */}
        <aside className="col-span-5 min-w-0 flex flex-col bg-white pr-2">
          {/* ওপরের বটম-রাইট কার্ভড ফটো বক্স */}
          <div className="w-full h-56 bg-[#171717] rounded-br-[64px] overflow-hidden shrink-0 flex items-center justify-center relative">
            {visibility.photo && data.avatarUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={data.avatarUrl}
                alt={data.fullName || "Profile"}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-5xl font-extrabold text-[#FACC15]">
                {(data.fullName || "U").charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          {/* মাঝখানের সূক্ষ্ম সাদা গ্যাপের পর টপ-রাইট কার্ভড ডার্ক সাইডবার */}
          <div className="mt-2 flex-1 bg-[#171717] text-white rounded-tr-[64px] pt-7 pb-8 flex flex-col justify-between space-y-6">
            <div className="px-6 space-y-6">
              {/* EDUCATION */}
              {visibility.education && data.education.length > 0 && (
                <section>
                  <h2 className={yellowPillHeading}>Education</h2>
                  <div className="space-y-3 pl-2">
                    {data.education.map((edu) => (
                      <div key={edu.id} className="space-y-0.5">
                        <h3 className="text-[11px] font-bold uppercase text-white leading-snug">
                          {edu.degree}
                        </h3>
                        <p className="text-[10.5px] text-neutral-300">
                          {edu.institution}
                          {edu.university ? ` — ${edu.university}` : ""}
                        </p>
                        <p className="text-[10px] font-mono text-neutral-400">
                          {edu.startYear}
                          {edu.startYear ? "-" : ""}
                          {edu.endYear || "Present"}
                          {edu.grade ? ` • ${edu.grade}` : ""}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* REFERENCE */}
              {visibility.references && data.references.length > 0 && (
                <section>
                  <h2 className={yellowPillHeading}>Reference</h2>
                  <div className="space-y-3 pl-2 text-[10.5px]">
                    {data.references.map((ref) => (
                      <div key={ref.id} className="space-y-0.5">
                        <p className="font-bold text-white">{ref.name}</p>
                        {ref.designation && (
                          <p className="text-neutral-300">{ref.designation}</p>
                        )}
                        {ref.contact && (
                          <p className="text-neutral-400 font-mono text-[10px]">
                            {ref.contact}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* LANGUAGES & HOBBIES */}
              {((visibility.languages && data.languages.length > 0) ||
                (visibility.hobbies && data.hobbies.length > 0)) && (
                <section className="space-y-3">
                  {visibility.languages && data.languages.length > 0 && (
                    <div>
                      <h2 className={yellowPillHeading}>Languages</h2>
                      <p className="text-[10.5px] text-neutral-300 pl-2">
                        {data.languages.join(" • ")}
                      </p>
                    </div>
                  )}

                  {visibility.hobbies && data.hobbies.length > 0 && (
                    <div>
                      <h2 className={yellowPillHeading}>Interests</h2>
                      <p className="text-[10.5px] text-neutral-300 pl-2">
                        {data.hobbies.join(" • ")}
                      </p>
                    </div>
                  )}
                </section>
              )}

              {/* PERSONAL INFO */}
              {visibility.personalDetails && hasPersonal && (
                <section>
                  <h2 className={yellowPillHeading}>Personal Info</h2>
                  <div className="space-y-0.5 pl-2 text-[10px] text-neutral-300">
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
                </section>
              )}
            </div>

            {/* নিচের হলুদ-বর্ডার স্ট্রাইপড CONTACT সেকশন (হুবহু ছবির মতো) */}
            {hasContact && (
              <section className="space-y-1.5 pt-2">
                {data.phone && (
                  <div className="flex items-stretch bg-neutral-800/70">
                    <span className="w-7 bg-[#FACC15] shrink-0" />
                    <div className="px-3 py-1.5 text-[10.5px] wrap-break-word">
                      <p className="font-bold text-white">Phone</p>
                      <p className="text-neutral-300">{data.phone}</p>
                    </div>
                  </div>
                )}

                {data.email && (
                  <div className="flex items-stretch bg-neutral-800/70">
                    <span className="w-7 bg-[#FACC15] shrink-0" />
                    <div className="px-3 py-1.5 text-[10.5px] wrap-break-word">
                      <p className="font-bold text-white">Email</p>
                      <p className="text-neutral-300">{data.email}</p>
                    </div>
                  </div>
                )}

                {visibility.socialLinks &&
                  data.socialLinks.map((link) => (
                    <div
                      key={link.id}
                      className="flex items-stretch bg-neutral-800/70"
                    >
                      <span className="w-7 bg-[#FACC15] shrink-0" />
                      <div className="px-3 py-1.5 text-[10.5px] wrap-break-word">
                        <p className="font-bold text-white">{link.platform}</p>
                        <p className="text-neutral-300">
                          {link.url.replace(/^https?:\/\//, "")}
                        </p>
                      </div>
                    </div>
                  ))}

                {data.location && (
                  <div className="flex items-stretch bg-neutral-800/70">
                    <span className="w-7 bg-[#FACC15] shrink-0" />
                    <div className="px-3 py-1.5 text-[10.5px] wrap-break-word">
                      <p className="font-bold text-white">Address</p>
                      <p className="text-neutral-300">{data.location}</p>
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>
        </aside>

        {/* ==================== RIGHT WHITE MAIN COLUMN (7 COLS) ==================== */}
        <main className="col-span-7 min-w-0 bg-white pr-7 pl-5 pb-8 flex flex-col justify-between">
          <div className="space-y-6">
            {/* ওপরের হলুদ ভার্টিক্যাল পিল সহ NAME & ROLE */}
            <header className="relative pt-10 pb-2">
              {/* নামের পেছনের হলুদ ক্যাপসুল ব্যাজ */}
              <div className="w-16 h-24 bg-[#FACC15] rounded-b-full absolute top-0 left-0 pointer-events-none" />

              <div className="relative z-10 pl-1">
                <h1 className="text-3xl sm:text-4xl uppercase tracking-tight text-neutral-950 leading-[1.05] wrap-break-word">
                  <span className="font-black block">{firstLineName}</span>
                  {secondLineName && (
                    <span className="font-light block tracking-wide text-neutral-800">
                      {secondLineName}
                    </span>
                  )}
                </h1>

                {data.title && (
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-500 mt-1.5 wrap-break-word">
                    {data.title}
                  </p>
                )}

                {visibility.sutraNetBadge && data.kagazId && (
                  <div className="pt-2">
                    <a
                      href={`/p/${data.kagazId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2 py-0.5 bg-neutral-900 text-[#FACC15] text-[9.5px] font-mono rounded-xs hover:bg-black transition-colors"
                    >
                      {data.isVerified && (
                        <ShieldCheck className="h-3 w-3 text-emerald-400" />
                      )}
                      <span>ID: {data.kagazId}</span>
                    </a>
                  </div>
                )}
              </div>
            </header>

            {/* ABOUT ME */}
            {((visibility.summary && data.summary.trim()) ||
              (visibility.objective && data.objective.trim())) && (
              <section>
                <h2 className={yellowPillHeading}>About Me</h2>
                <p className="text-[11px] text-neutral-600 leading-relaxed whitespace-pre-line">
                  {data.summary.trim() ? data.summary : data.objective}
                </p>
              </section>
            )}

            {/* WORK EXPERIENCE (বামে সাল, ডানে কাজের বিবরণ — হুবহু ছবির মতো) */}
            {visibility.experience && data.experience.length > 0 && (
              <section>
                <h2 className={yellowPillHeading}>Work Experience</h2>

                <div className="space-y-4">
                  {data.experience.map((exp) => (
                    <div
                      key={exp.id}
                      className="grid grid-cols-12 gap-2 items-baseline"
                    >
                      <div className="col-span-4 text-[10px] font-mono font-bold text-neutral-800">
                        {exp.startDate}
                        {(exp.startDate || exp.isCurrent) && "-"}
                        {exp.isCurrent ? "Present" : exp.endDate}
                      </div>

                      <div className="col-span-8 space-y-0.5">
                        <h3 className="text-[11px] font-extrabold uppercase text-neutral-900">
                          {exp.designation || exp.company}
                        </h3>
                        <p className="text-[10.5px] font-semibold text-neutral-600">
                          {exp.company}
                          {exp.employmentType ? ` / ${exp.employmentType}` : ""}
                        </p>
                        {exp.responsibilities && (
                          <p className="text-[10.5px] text-neutral-600 leading-relaxed whitespace-pre-line pt-0.5">
                            {exp.responsibilities}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* PROJECTS */}
            {visibility.projects && data.projects.length > 0 && (
              <section>
                <h2 className={yellowPillHeading}>Projects</h2>

                <div className="space-y-3">
                  {data.projects.map((proj) => (
                    <div
                      key={proj.id}
                      className="grid grid-cols-12 gap-2 items-baseline"
                    >
                      <div className="col-span-4 text-[9.5px] font-mono text-neutral-500 break-all">
                        {proj.projectUrl
                          ? proj.projectUrl.replace(/^https?:\/\//, "")
                          : "Featured"}
                      </div>

                      <div className="col-span-8 space-y-0.5">
                        <h3 className="text-[11px] font-extrabold uppercase text-neutral-900">
                          {proj.title}
                        </h3>
                        {proj.technologies && (
                          <p className="text-[10px] font-mono text-neutral-600">
                            {proj.technologies}
                          </p>
                        )}
                        {proj.description && (
                          <p className="text-[10.5px] text-neutral-600 leading-relaxed">
                            {proj.description}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* SKILLS (২-কলামে হলুদ + কালো বার সহ ছবির মতো) */}
            {visibility.skills && data.skills.length > 0 && (
              <section>
                <h2 className={yellowPillHeading}>Skills</h2>

                <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 pt-1">
                  {data.skills.map((skill, idx) => (
                    <div key={`${skill}-${idx}`} className="space-y-1">
                      <p className="text-[10.5px] font-semibold text-neutral-800 truncate">
                        {skill}
                      </p>
                      <div className="w-full h-1 bg-neutral-900 rounded-full overflow-hidden">
                        <div className="h-full w-4/5 bg-[#FACC15]" />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* CERTIFICATIONS & ACHIEVEMENTS */}
            {((visibility.certifications && data.certifications.length > 0) ||
              (visibility.achievements && data.achievements.length > 0)) && (
              <section>
                <h2 className={yellowPillHeading}>
                  Certifications &amp; Awards
                </h2>
                <div className="space-y-1 text-[10.5px]">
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
                          <span className="text-[9.5px] font-mono text-neutral-500">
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
                          <span className="text-[9.5px] font-mono text-neutral-500">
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
              <section>
                <h2 className={yellowPillHeading}>
                  {data.customSectionTitle || "Additional Information"}
                </h2>
                <p className="text-[10.5px] text-neutral-600 leading-relaxed whitespace-pre-line">
                  {data.customSectionContent}
                </p>
              </section>
            )}
          </div>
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
          border-top: 1px solid #e5e5e5;
          font-family: monospace;
          font-size: 9.5px;
          line-height: 1.55;
          color: #737373;
          text-align: center;
        }
      `}</style>
    </div>
  );
}
