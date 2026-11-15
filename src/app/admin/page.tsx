import Link from "next/link";
import { CalendarCheck2 } from "lucide-react";
import { requireUser } from "@/lib/auth-server";
import { getAppointments, getBays, getPendingAppointments, getServices, getShop } from "@/lib/data";
import { getDueSoon, getSearchEntries, hydrateAppointments } from "@/lib/views";
import { dayHours, halfHourOptions, openDays } from "@/lib/hours";
import { toSheetItem } from "@/lib/sheet-item";
import { fmtDayLong, fmtTime } from "@/lib/format";
import { PlateSearch } from "@/components/plate-search";
import { StatusLegend } from "@/components/status";
import { AppointmentProvider } from "@/components/admin/appointment-sheet";
import { Approvals } from "@/components/admin/approvals";
import { DueList } from "@/components/admin/due-list";
import { NewAppointment } from "@/components/admin/new-appointment";
import { WeekCalendar } from "@/components/admin/week-calendar";
import type { CalDay } from "@/components/admin/month-calendar";

export const metadata = { title: "Πρόγραμμα" };
export const dynamic = "force-dynamic";

const pad = (n: number) => String(n).padStart(2, "0");
const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseDay = (s?: string) => {
  const m = s?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : undefined;
};
/** Η Δευτέρα της εβδομάδας που περιέχει την ημερομηνία */
const mondayOf = (d: Date) => {
  const out = new Date(d);
  out.setHours(0, 0, 0, 0);
  out.setDate(out.getDate() - ((out.getDay() + 6) % 7));
  return out;
};
const fmtRange = (from: Date, to: Date) => {
  const sameMonth = from.getMonth() === to.getMonth();
  const day = (d: Date) => new Intl.DateTimeFormat("el-GR", { day: "numeric", timeZone: "Europe/Athens" }).format(d);
  const dayMonth = (d: Date) => new Intl.DateTimeFormat("el-GR", { day: "numeric", month: "long", timeZone: "Europe/Athens" }).format(d);
  return sameMonth ? `${day(from)}–${dayMonth(to)}` : `${dayMonth(from)} – ${dayMonth(to)}`;
};

export default async function WeekPage({ searchParams }: { searchParams: Promise<{ d?: string; new?: string; at?: string; plate?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const shop = await getShop();

  const today = new Date();
  const todayKey = dateKey(today);
  const weekStart = mondayOf(parseDay(sp.d) ?? today);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);
  const isCurrentWeek = weekStart.getTime() === mondayOf(today).getTime();

  const [bays, services, entries, items, pending, due] = await Promise.all([
    getBays(),
    getServices(),
    getSearchEntries(),
    getAppointments({ from: weekStart, to: weekEnd }).then(hydrateAppointments),
    getPendingAppointments().then(hydrateAppointments),
    getDueSoon(),
  ]);

  const byDay = new Map<string, CalDay["entries"]>();
  for (const it of items) {
    if (it.appt.status === "cancelled") continue;
    const k = dateKey(new Date(it.appt.start));
    byDay.set(k, [...(byDay.get(k) ?? []), { time: fmtTime(it.appt.start), status: it.appt.status, item: toSheetItem(it, bays) }]);
  }

  const dayQ = sp.d ? `d=${sp.d}&` : "";
  const days: CalDay[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    const key = dateKey(d);
    const hours = dayHours(shop, d.getDay());
    days.push({
      key,
      num: d.getDate(),
      label: fmtDayLong(d),
      inMonth: true,
      isToday: key === todayKey,
      closed: !hours,
      newHref: `?${dayQ}new=1&at=${key}T${pad(Math.floor((hours?.open ?? 540) / 60))}:00`,
      entries: byDay.get(key) ?? [],
    });
  }

  const active = items.filter((t) => t.appt.status !== "cancelled");
  const todayItems = (byDay.get(todayKey) ?? []).filter((e) => e.status !== "cancelled");
  const next = isCurrentWeek ? todayItems.find((e) => e.status === "confirmed" && new Date(e.item.start) > new Date()) : undefined;
  const closedCols = [0, 1, 2, 3, 4, 5, 6].filter((i) => !dayHours(shop, (i + 1) % 7));

  const prev = new Date(weekStart);
  prev.setDate(prev.getDate() - 7);
  const nextWeek = new Date(weekStart);
  nextWeek.setDate(nextWeek.getDate() + 7);
  const lastDay = new Date(weekStart);
  lastDay.setDate(lastDay.getDate() + 6);

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-ink-3">Εβδομαδιαίο πρόγραμμα</p>
            <h1 className="display mt-1 text-[32px] leading-none sm:text-[38px]">{fmtRange(weekStart, lastDay)}</h1>
            <p className="mt-2.5 text-[15px] text-ink-2">
              {active.length} ραντεβού αυτή την εβδομάδα
              {isCurrentWeek && <>, {todayItems.length} σήμερα</>}
              {next ? (
                <>
                  . Επόμενο στις <span className="font-semibold text-ink tnum">{fmtTime(next.item.start)}</span>, {next.item.serviceName.toLowerCase()} για το {next.item.vehicle}.
                </>
              ) : (
                "."
              )}
            </p>
          </div>
          <NewAppointment
            key={`${sp.new ?? ""}|${sp.at ?? ""}|${sp.plate ?? ""}`}
            services={services}
            entries={entries}
            times={halfHourOptions(shop)}
            openWeekdays={openDays(shop).map((d) => d.day)}
            initial={{ open: sp.new === "1", plate: sp.plate, at: sp.at }}
          />
        </div>
        <PlateSearch entries={entries} />
      </header>

      <section aria-labelledby="week" className="space-y-3">
        <h2 id="week" className="sr-only">Πρόγραμμα εβδομάδας</h2>
        <AppointmentProvider services={services} technicians={shop.technicians} times={halfHourOptions(shop)} canCancel={user.role === "owner"}>
          <WeekCalendar
            days={days}
            closedCols={closedCols}
            prevHref={`?d=${dateKey(prev)}`}
            nextHref={`?d=${dateKey(nextWeek)}`}
            todayHref="/admin"
            isCurrentWeek={isCurrentWeek}
          />
        </AppointmentProvider>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <StatusLegend />
          <p className="text-[13px] text-ink-3">Πάτα ένα ραντεβού για το επόμενο βήμα.</p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <section className="panel overflow-hidden" aria-labelledby="pending">
          <header className="flex items-center justify-between border-b border-line-2 px-5 py-3.5">
            <h2 id="pending" className="flex items-center gap-2 text-[16px] font-semibold">
              Αιτήματα online
              {pending.length > 0 && (
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-signal px-1.5 text-[12px] tnum">{pending.length}</span>
              )}
            </h2>
            <span className="text-[13px] text-ink-3">Περιμένουν επιβεβαίωση</span>
          </header>
          <Approvals
            canReject={user.role === "owner"}
            items={pending.slice(0, 5).map((p) => ({
              id: p.appt.id,
              start: p.appt.start,
              plate: p.vehicle.plate,
              vehicle: `${p.vehicle.make} ${p.vehicle.model}`,
              customer: p.customer.name,
              service: p.service.name,
              notes: p.appt.notes,
              ownerMismatch: p.appt.customerId !== p.vehicle.ownerId,
            }))}
          />
          {pending.length > 5 && (
            <Link href="/admin/calendar" className="block border-t border-line-2 px-5 py-3 text-[14px] font-medium text-brand hover:underline">
              Και άλλα {pending.length - 5} στο ημερολόγιο
            </Link>
          )}
        </section>

        <section className="panel overflow-hidden" aria-labelledby="due">
          <header className="flex items-center justify-between border-b border-line-2 px-5 py-3.5">
            <h2 id="due" className="text-[16px] font-semibold">Λήξεις και service</h2>
            <span className="flex items-center gap-1.5 text-[13px] text-ink-3">
              <CalendarCheck2 size={14} /> 30 ημέρες
            </span>
          </header>
          <DueList items={due.slice(0, 7)} />
        </section>
      </div>
    </div>
  );
}
