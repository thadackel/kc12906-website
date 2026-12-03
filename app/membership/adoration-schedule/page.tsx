import { createPageMetadata } from "@/app/seo";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import SectionTitle from "@/components/SectionTitle";
import Image from "next/image";
import Link from "next/link";

const scheduleUrl = "/documents/adoration-schedule-2027.pdf";

export const metadata = createPageMetadata(
  "2027 Adoration Schedule",
  "View the 2027 Eucharistic Adoration schedule for Knights of Columbus Council 12906.",
  "/membership/adoration-schedule",
);

export default function AdorationSchedulePage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-7xl px-6 py-16">
        <SectionTitle
          eyebrow="Membership"
          title="Adoration Schedule"
          subtitle="Council 12906 members are scheduled for Eucharistic Adoration throughout 2027. Please review the schedule below and arrive promptly for your assigned Sunday."
        />

        <section className="mx-auto mt-10 max-w-5xl overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-lg">
          <div className="flex flex-col gap-4 border-b border-blue-100 bg-blue-50 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-black uppercase tracking-widest text-blue-700">
                Council 12906
              </p>
              <h2 className="mt-2 text-2xl font-black text-blue-950">
                2027 Adoration Schedule
              </h2>
            </div>
            <Link
              href={scheduleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 justify-center rounded-xl bg-yellow-500 px-6 py-3 font-black text-blue-950 transition hover:bg-yellow-400"
            >
              View PDF
            </Link>
          </div>

          <div className="space-y-6 bg-slate-100 p-4 sm:p-8">
            {[1, 2].map((page) => (
              <Image
                key={page}
                src={`/images/documents/adoration-schedule-2027-page-${page}.png`}
                alt={`Council 12906 2027 Adoration Schedule, page ${page}`}
                width={935}
                height={1210}
                className="mx-auto h-auto w-full max-w-[935px] bg-white shadow-md"
                priority={page === 1}
              />
            ))}
          </div>
        </section>

        <p className="mx-auto mt-6 max-w-3xl text-center leading-7 text-slate-600">
          Use the View PDF button to open or print the original two-page schedule.
        </p>
      </main>
      <Footer />
    </>
  );
}
