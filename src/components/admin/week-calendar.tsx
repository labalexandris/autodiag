import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { statusMeta, serviceColorOf } from "@/lib/labels";
import { cn } from "@/lib/format";
import { Plate } from "@/components/plate";
import { Fuse } from "@/components/status";
import { AppointmentCard } from "@/components/admin/appointment-sheet";
import { ScrollToToday } from "@/components/admin/scroll-to-today";
import type { CalDay } from "@/components/admin/month-calendar";

const weekdaysShort = ["Δευ", "Τρί", "Τετ", "Πέμ", "Παρ", "Σάβ", "Κυρ"];

/**
 * Εβδομαδιαίο πρόγραμμα: η πρώτη εικόνα όταν ανοίγει η εφαρμογή. Επτά στήλες
 * Δευτέρα–Κυριακή με όλα τα ραντεβού της κάθε μέρας, η σημερινή τονισμένη.
 * Στο κινητό γίνεται λίστα μέρα-μέρα.
 */
export function WeekCalendar({
  days,
  closedCols,
  prevHref,
  nextHref,
  todayHref,
  isCurrentWeek,
}: {
  days: CalDay[];
  closedCols: number[];
  prevHref: string;
  nextHref: string;
  todayHref: string;
  isCurrentWeek: boolean;
}) {
  const cols = days.map((_, i) => (closedCols.includes(i) ? "minmax(0,0.35fr)" : "minmax(0,1fr)")).join(" ");

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex -space-x-px">
          <Link href={prevHref} className="btn btn-outline w-10 rounded-r-none px-0" aria-label="Προηγούμενη εβδομάδα">
            <ChevronLeft size={20} strokeWidth={2.5} />
          </Link>
          <Link
            href={todayHref}
            className={cn("btn btn-outline rounded-none", isCurrentWeek && "pointer-events-none text-ink-3")}
            aria-disabled={isCurrentWeek}
          >
            Τρέχουσα εβδομάδα
          </Link>
          <Link href={nextHref} className="btn btn-outline w-10 rounded-l-none px-0" aria-label="Επόμενη εβδομάδα">
            <ChevronRight size={20} strokeWidth={2.5} />
          </Link>
        </div>
      </div>

      {/* Desktop / tablet: επτά στήλες */}
      <div className="panel hidden overflow-hidden md:block">
        <div className="grid border-b border-line-2" style={{ gridTemplateColumns: cols }}>
          {days.map((d, i) => (
            <div
              key={d.key}
              className={cn(
                "flex items-baseline gap-1.5 px-2.5 py-2.5",
                i < 6 && "border-r border-line-2",
                d.isToday && "bg-brand-soft/50",
              )}
            >
              <span
                className={cn(
                  "grid h-7 min-w-7 place-items-center rounded-lg px-1 text-[14px] font-semibold tnum",
                  d.isToday ? "bg-brand text-white" : "text-ink",
                  d.closed && !d.isToday && "text-ink-3",
                )}
              >
                {d.num}
              </span>
              {!closedCols.includes(i) && (
                <span className={cn("text-[12.5px] font-semibold uppercase tracking-wide", d.isToday ? "text-brand-ink" : "text-ink-3")}>
                  {weekdaysShort[i]}
                </span>
              )}
              {d.entries.length > 0 && <span className="ml-auto text-[11.5px] text-ink-3 tnum">{d.entries.length}</span>}
            </div>
          ))}
        </div>
        <div className="grid" style={{ gridTemplateColumns: cols }}>
          {days.map((d, i) => (
            <div
              key={d.key}
              className={cn(
                "group flex min-h-[380px] min-w-0 flex-col gap-1.5 p-1.5",
                i < 6 && "border-r border-line-2",
                d.closed && "bg-sunk/50",
                d.isToday && "bg-brand-soft/25",
              )}
            >
              {d.closed && d.entries.length === 0 && (
                <span className="mt-4 rotate-180 self-center text-[11.5px] uppercase tracking-[0.18em] text-ink-3 [writing-mode:vertical-rl]">
                  Κλειστά
                </span>
              )}
              {d.entries.map((e) => {
                const m = statusMeta[e.status];
                const c = serviceColorOf(e.item.serviceId);
                const done = e.status === "done" || e.status === "no_show";
                return (
                  <AppointmentCard
                    key={e.item.id}
                    item={e.item}
                    style={{ borderColor: done ? `color-mix(in srgb, ${m.fuse} 45%, transparent)` : m.fuse }}
                    title={`${e.time} ${e.item.serviceName}\n${e.item.customerName}, ${e.item.plate}\n${e.item.bayName} · ${m.label}`}
                    className={cn(
                      "relative block w-full min-w-0 overflow-hidden rounded-lg border-[1.5px] bg-panel py-1.5 pl-3 pr-2 text-left text-[12px] leading-[1.35] transition-shadow hover:shadow-[0_4px_14px_-4px_rgba(21,24,29,0.3)]",
                      e.status === "pending" && "bg-signal-soft",
                      done && "bg-sunk",
                    )}
                  >
                    <span className="absolute inset-y-0 left-0 w-[3px]" style={{ background: m.fuse }} />
                    <span className="flex min-w-0 items-center justify-between gap-1">
                      <span className={cn("text-[13px] font-bold tnum", done ? "text-ink-3" : "text-brand")}>{e.time}</span>
                      <Plate plate={e.item.plate} size="xs" className="shrink-0" />
                    </span>
                    <span className={cn("mt-0.5 block truncate text-[12.5px] font-bold", done ? "text-ink-2" : "text-ink", e.status === "no_show" && "line-through")}>
                      {e.item.customerName}
                    </span>
                    <span
                      className="mt-0.5 inline-block max-w-full truncate rounded px-1.5 py-px text-[11.5px] font-semibold"
                      style={{ color: c.fg, background: c.bg, opacity: done ? 0.75 : 1 }}
                    >
                      {e.item.serviceName}
                    </span>
                    <span className="mt-1 flex min-w-0 items-center gap-1 text-[11.5px]">
                      <span className="shrink-0 rounded bg-ink px-1.5 py-px text-[11px] font-semibold text-white" style={{ opacity: done ? 0.6 : 1 }}>
                        {e.item.make}
                      </span>
                      <span className="truncate text-ink-2">{e.item.model}</span>
                    </span>
                  </AppointmentCard>
                );
              })}
              {!d.closed && (
                <Link
                  href={d.newHref}
                  scroll={false}
                  className="flex h-8 items-center justify-center gap-1 rounded-lg text-[12.5px] font-medium text-brand opacity-0 transition-opacity hover:bg-brand-soft focus-visible:opacity-100 group-hover:opacity-100"
                  aria-label={`Νέο ραντεβού, ${d.label}`}
                >
                  <Plus size={14} /> Ραντεβού
                </Link>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Κινητό: μέρα-μέρα σε λίστα */}
      <div className="space-y-5 md:hidden">
        <ScrollToToday />
        {days
          .filter((d) => !d.closed || d.entries.length)
          .map((d) => (
            <section key={d.key} id={d.isToday ? "today" : undefined} className="scroll-mt-20">
              <h2 className={cn("mb-2 flex items-baseline gap-2 text-[15px] font-semibold first-letter:uppercase", d.isToday && "text-brand")}>
                {d.label}
                <span className="text-[13px] font-normal text-ink-3">{d.entries.length ? `${d.entries.length} ραντεβού` : "ελεύθερη"}</span>
                {!d.closed && (
                  <Link href={d.newHref} scroll={false} className="ml-auto text-[13px] font-medium text-brand">
                    + Ραντεβού
                  </Link>
                )}
              </h2>
              {d.entries.length > 0 && (
                <ul className="panel divide-y divide-line-2 overflow-hidden">
                  {d.entries.map((e) => (
                    <li key={e.item.id} className={cn(e.status === "pending" && "bg-signal-soft/60")}>
                      <AppointmentCard item={e.item} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                        <span className={cn("w-11 text-[14px] font-semibold tnum", (e.status === "done" || e.status === "no_show") && "text-ink-3")}>{e.time}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14.5px] font-bold">{e.item.customerName}</span>
                          <span
                            className="mt-0.5 inline-block max-w-full truncate rounded px-1.5 py-px text-[12px] font-semibold"
                            style={{ color: serviceColorOf(e.item.serviceId).fg, background: serviceColorOf(e.item.serviceId).bg }}
                          >
                            {e.item.serviceName}
                          </span>
                          <span className="mt-1 flex min-w-0 items-center gap-1 text-[12px]">
                            <span className="shrink-0 rounded bg-ink px-1.5 py-px text-[11.5px] font-semibold text-white">{e.item.make}</span>
                            <span className="truncate text-ink-2">{e.item.model}</span>
                          </span>
                        </span>
                        <Plate plate={e.item.plate} size="xs" />
                        <Fuse color={statusMeta[e.status].fuse} />
                      </AppointmentCard>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
      </div>
    </div>
  );
}
