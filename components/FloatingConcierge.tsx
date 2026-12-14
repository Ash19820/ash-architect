"use client";

import React, { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Calendar,
  ArrowUpRight,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Clock,
  Download,
  Plus,
} from "lucide-react";

const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";
const SUBMIT_COOLDOWN_MS = 10_000;

const CONCIERGE_CONFIG = {
  brandName: "Book Consultation",
  subtitle: "ARUN Architects",
  launcherLabel: "Book Slot",
  whatsappGreeting: "Hi ARUN Architects! I'd like to schedule a consultation.",
  includeSaturday: true,
  includeSunday: false,
  daysToShow: 4,
  timeSlots: [
    { label: "10:00 AM", hour24: 10, minute: 0 },
    { label: "12:30 PM", hour24: 12, minute: 30 },
    { label: "3:30 PM", hour24: 15, minute: 30 },
    { label: "6:00 PM", hour24: 18, minute: 0 },
  ],
  services: [
    {
      label: "Architectural Design",
      href: "#services",
      desc: "Holistic building conception from conceptual envelope to structural articulation.",
    },
    {
      label: "Interior Architecture",
      href: "#services",
      desc: "Bespoke spatial choreography focused on sensory depth, tactile materials, and light.",
    },
    {
      label: "Office & Workplace Design",
      href: "#services",
      desc: "High-performance collaborative environments built around modern working rituals.",
    },
    {
      label: "Strategic Masterplanning",
      href: "#services",
      desc: "Urban and institutional development frameworks optimizing density and flow.",
    },
    {
      label: "Bespoke Furniture & Product",
      href: "#services",
      desc: "Custom limited-edition architectural furniture and tactile interior artifacts.",
    },
  ],
  faqs: [
    {
      q: "How do we initiate an architectural commission?",
      a: "Discovery begins with a 30-minute site and brief consultation with our New Delhi studio, followed by a tailored spatial concept and fee proposal within 5–7 business days.",
    },
    {
      q: "What project scales and typologies do you take on?",
      a: "We design private residences, flagship workplaces, hospitality interiors, cultural pavilions, and bespoke furniture commissions across India and internationally.",
    },
    {
      q: "Do you handle turnkey execution and site oversight?",
      a: "Yes. From conceptual architecture and technical tender preparation to on-site quality assurance and craftsmanship control.",
    },
    {
      q: "Where is ARUN Architects based?",
      a: "Our studio is in Chanakyapuri, New Delhi, India, and we collaborate on architectural and spatial commissions globally.",
    },
  ],
};

type BotView = "book" | "faqs" | "services" | "booked";

interface DayOption {
  label: string;
  weekday: string;
  shortDate: string;
  year: number;
  month: number;
  day: number;
}

interface FloatingConciergeProps {
  onOpenContact?: () => void;
}

function getUpcomingVisitDays(
  count: number,
  includeSaturday: boolean,
  includeSunday: boolean
): DayOption[] {
  const days: DayOption[] = [];
  const cursor = new Date();
  cursor.setDate(cursor.getDate() + 1);

  while (days.length < count) {
    const dow = cursor.getDay();
    const isSat = dow === 6;
    const isSun = dow === 0;
    if ((!isSat || includeSaturday) && (!isSun || includeSunday)) {
      days.push({
        label: cursor.toLocaleDateString("en-IN", {
          weekday: "short",
          month: "short",
          day: "numeric",
        }),
        weekday: cursor.toLocaleDateString("en-IN", { weekday: "short" }),
        shortDate: cursor.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
        }),
        year: cursor.getFullYear(),
        month: cursor.getMonth() + 1,
        day: cursor.getDate(),
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatIcsTimestamp(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}` +
    `T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}00Z`
  );
}

function downloadAppointmentIcs(params: {
  title: string;
  description: string;
  day: DayOption | undefined;
  hour24: number;
  minute: number;
}) {
  const { title, description, day, hour24, minute } = params;
  const start = day
    ? new Date(day.year, day.month - 1, day.day, hour24, minute, 0)
    : new Date(Date.now() + 24 * 60 * 60 * 1000);
  const end = new Date(start.getTime() + 30 * 60 * 1000);

  const escapedDesc = description.replace(/\n/g, "\\n");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ARUN Architects//Appointment//EN",
    "BEGIN:VEVENT",
    `UID:${Date.now()}@arunarchitects`,
    `DTSTAMP:${formatIcsTimestamp(new Date())}`,
    `DTSTART:${formatIcsTimestamp(start)}`,
    `DTEND:${formatIcsTimestamp(end)}`,
    `SUMMARY:${title}`,
    `DESCRIPTION:${escapedDesc}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "arun-architects-consultation.ics";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function WhatsAppIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
      <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
    </svg>
  );
}

export function FloatingConcierge({ onOpenContact }: FloatingConciergeProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [view, setView] = useState<BotView>("book");
  const [activeFaqIndex, setActiveFaqIndex] = useState<number | null>(0);

  const [notice, setNotice] = useState<string | null>(null);
  const [availableDays, setAvailableDays] = useState<DayOption[]>([]);
  const [timezone, setTimezone] = useState("IST");

  const [showEmail, setShowEmail] = useState(false);
  const [showNote, setShowNote] = useState(false);
  const [isCustomDate, setIsCustomDate] = useState(false);
  const [customDateIso, setCustomDateIso] = useState("");
  const [minDateIso, setMinDateIso] = useState("");

  const [appt, setAppt] = useState({
    topic: "Studio Consultation",
    date: "",
    time: CONCIERGE_CONFIG.timeSlots[0].label,
    name: "",
    phone: "",
    email: "",
    notes: "",
  });

  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [lastSummary, setLastSummary] = useState<string>("");

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastSubmittedAtRef = useRef<number>(0);

  const whatsappNumber = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");
  const hasWhatsApp = whatsappNumber.length >= 7;
  const web3FormsKey = (process.env.NEXT_PUBLIC_WEB3FORMS_KEY ?? "").trim();

  // Populate upcoming dates (including Saturdays) & timezone strictly client-side
  useEffect(() => {
    const days = getUpcomingVisitDays(
      CONCIERGE_CONFIG.daysToShow,
      CONCIERGE_CONFIG.includeSaturday,
      CONCIERGE_CONFIG.includeSunday
    );
    setAvailableDays(days);
    setAppt((prev) => ({ ...prev, date: prev.date || days[0]?.label || "" }));
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setMinDateIso(
      `${tomorrow.getFullYear()}-${pad2(tomorrow.getMonth() + 1)}-${pad2(tomorrow.getDate())}`
    );
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) setTimezone(tz);
    } catch {}
  }, []);

  // Reset scroll position when switching views
  useEffect(() => {
    if (isOpen && scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [isOpen, view]);

  // Escape key dismissal + background scroll lock on mobile sheet
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    const isMobile = window.innerWidth < 640;
    const prevOverflow = document.body.style.overflow;
    if (isMobile) {
      document.body.style.overflow = "hidden";
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (isMobile) {
        document.body.style.overflow = prevOverflow;
      }
    };
  }, [isOpen]);

  const buildWhatsAppUrl = (text: string) =>
    `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`;

  const showTempNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 4500);
  };

  const resetBooking = () => {
    setView("book");
    setSendError(null);
    setLastSummary("");
  };

  const formatAppointmentSummary = () =>
    [
      "ARUN Architects — Consultation Request",
      `Preferred Date: ${appt.date || "Flexible"}`,
      `Time Slot: ${appt.time} (${timezone})`,
      `Name: ${appt.name.trim()}`,
      appt.phone.trim() ? `Mobile / WhatsApp: ${appt.phone.trim()}` : null,
      appt.email.trim() ? `Email: ${appt.email.trim()}` : null,
      appt.notes.trim() ? `Note: ${appt.notes.trim()}` : null,
    ]
      .filter(Boolean)
      .join("\n");

  const getPhoneDigits = (raw: string) => raw.replace(/\D/g, "");
  const isValidEmail = (raw: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());

  const validateAppointment = (): boolean => {
    if (isCustomDate && !customDateIso) {
      setSendError("Please select your preferred custom date.");
      return false;
    }

    if (appt.name.trim().length < 2) {
      setSendError("Please enter your name.");
      return false;
    }

    const phoneDigits = getPhoneDigits(appt.phone);
    const hasPhone = phoneDigits.length >= 10;
    const hasEmail = isValidEmail(appt.email);

    if (!hasPhone && !hasEmail) {
      setSendError("Please enter a valid 10-digit Mobile/WhatsApp number or email.");
      return false;
    }

    if (appt.phone.trim() && !hasPhone) {
      setSendError("Please enter a valid 10-digit Mobile / WhatsApp number.");
      return false;
    }

    if (appt.email.trim() && !hasEmail) {
      setSendError("Please enter a valid email address or leave it blank.");
      return false;
    }

    if (Date.now() - lastSubmittedAtRef.current < SUBMIT_COOLDOWN_MS) {
      setSendError("Your request was just sent—please wait a few seconds before sending again.");
      return false;
    }

    setSendError(null);
    return true;
  };

  const handleConfirmAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSending || !validateAppointment()) return;

    const summary = formatAppointmentSummary();
    setLastSummary(summary);

    if (!web3FormsKey) {
      if (process.env.NODE_ENV === "development") {
        console.warn("FloatingConcierge: NEXT_PUBLIC_WEB3FORMS_KEY is not set; showing local confirmation.");
      }
      lastSubmittedAtRef.current = Date.now();
      setView("booked");
      return;
    }

    const trimmedEmail = appt.email.trim();
    const trimmedPhone = appt.phone.trim();
    const hasEmail = isValidEmail(trimmedEmail);

    const payload: Record<string, string> = {
      access_key: web3FormsKey,
      subject: `[ARUN Studio Slot] ${appt.name.trim()} — ${appt.date} at ${appt.time}`,
      from_name: "ARUN Architects Booking",
      name: appt.name.trim(),
      phone: trimmedPhone || "Not provided",
      topic: appt.topic,
      preferred_date: appt.date,
      preferred_time: `${appt.time} (${timezone})`,
      message: summary,
    };

    if (hasEmail) {
      payload.email = trimmedEmail;
      payload.replyto = trimmedEmail;
    }

    setIsSending(true);
    try {
      const res = await fetch(WEB3FORMS_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await res.json().catch(() => null);
      if (!res.ok || !result?.success) {
        setSendError(result?.message || "Could not submit your booking. Please try again.");
        return;
      }

      lastSubmittedAtRef.current = Date.now();
      setView("booked");
    } catch {
      setSendError("Network error while booking. Please check your connection and try again.");
    } finally {
      setIsSending(false);
    }
  };

  const customDayObj: DayOption | undefined =
    isCustomDate && customDateIso
      ? (() => {
          const [y, m, d] = customDateIso.split("-").map(Number);
          if (!y || !m || !d) return undefined;
          const dt = new Date(y, m - 1, d);
          return {
            label: appt.date,
            weekday: dt.toLocaleDateString("en-IN", { weekday: "short" }),
            shortDate: dt.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
            year: y,
            month: m,
            day: d,
          };
        })()
      : undefined;

  const selectedDayObj =
    customDayObj || availableDays.find((d) => d.label === appt.date) || availableDays[0];
  const selectedSlotObj =
    CONCIERGE_CONFIG.timeSlots.find((s) => s.label === appt.time) ||
    CONCIERGE_CONFIG.timeSlots[0];

  return (
    <>
      {/* Mobile Backdrop Overlay (Tap outside to close) */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="concierge-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-[94] bg-black/65 backdrop-blur-[2px] sm:bg-transparent sm:backdrop-blur-none sm:pointer-events-none"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Floating Bottom-Right Dock + Mobile Bottom-Sheet / Desktop Card */}
      <div className="fixed bottom-4 right-4 sm:bottom-7 sm:right-7 z-[95] flex flex-col items-end gap-3 pointer-events-none pb-[env(safe-area-inset-bottom)]">
        {/* Ephemeral Notice */}
        <AnimatePresence>
          {notice && (
            <motion.div
              key="concierge-notice"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              role="status"
              className="pointer-events-auto max-w-[300px] rounded-xl border border-white/15 bg-[#0a0a0c]/95 backdrop-blur-xl px-4 py-3 text-xs text-zinc-200 shadow-2xl"
            >
              {notice}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Booking Overlay: Full-width bottom sheet on mobile, 400px card on desktop */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              key="concierge-dialog"
              role="dialog"
              aria-modal="true"
              aria-label={CONCIERGE_CONFIG.brandName}
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.19, 1, 0.22, 1] }}
              className="pointer-events-auto fixed inset-x-3 bottom-3 z-[96] sm:static sm:w-[400px] max-h-[85dvh] sm:max-h-[calc(100dvh-6.5rem)] rounded-2xl border border-white/15 bg-[#08080a]/98 backdrop-blur-2xl text-white shadow-[0_24px_80px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-white/10 bg-[#060606]/95 shrink-0">
                <div className="flex items-center gap-3">
                  <span className="font-editorial-mono text-xs tracking-[0.25em] text-white flex items-center gap-1">
                    <span>ΛRUN</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-[#9BD4D7] inline-block" />
                  </span>
                  <span className="h-4 w-[1px] bg-white/15" aria-hidden="true" />
                  <span className="text-sm font-semibold tracking-tight text-white">
                    {CONCIERGE_CONFIG.brandName}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  {view === "booked" && (
                    <button
                      type="button"
                      onClick={resetBooking}
                      title="Reset form"
                      aria-label="Reset booking form"
                      className="min-w-[44px] min-h-[44px] rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors flex items-center justify-center cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    title="Close"
                    aria-label="Close booking panel"
                    className="min-w-[44px] min-h-[44px] -mr-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Direct View Switcher */}
              {view !== "booked" && (
                <div className="grid grid-cols-3 gap-1.5 p-2 bg-[#060606] border-b border-white/10 shrink-0">
                  {[
                    { id: "book" as const, label: "Book Slot" },
                    { id: "faqs" as const, label: "FAQs" },
                    { id: "services" as const, label: "Services" },
                  ].map((tab) => {
                    const active = view === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setSendError(null);
                          setView(tab.id);
                        }}
                        className={`min-h-[44px] rounded-lg text-xs sm:text-[13px] font-medium transition-colors cursor-pointer ${
                          active
                            ? "bg-[#9BD4D7] text-black font-semibold"
                            : "text-zinc-400 hover:text-white hover:bg-white/5"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Scrollable Body */}
              <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3 overscroll-contain"
              >
                {/* Direct Appointment Booking Form */}
                {view === "book" && (
                  <form onSubmit={handleConfirmAppointment} className="space-y-3">
                    {/* Preferred Day (4 upcoming days + Custom date option on 1 clean row) */}
                    {availableDays.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="text-xs font-medium text-zinc-300 block">
                          Select Date
                        </span>
                        <div className="grid grid-cols-5 gap-1 sm:gap-1.5">
                          {availableDays.map((day) => {
                            const active = !isCustomDate && appt.date === day.label;
                            return (
                              <button
                                key={day.label}
                                type="button"
                                onClick={() => {
                                  setIsCustomDate(false);
                                  setAppt({ ...appt, date: day.label });
                                }}
                                className={`min-h-[44px] rounded-lg px-0.5 py-1 border flex flex-col items-center justify-center leading-tight transition-colors cursor-pointer ${
                                  active
                                    ? "border-[#9BD4D7] bg-[#9BD4D7]/15 text-white font-medium"
                                    : "border-white/10 text-zinc-400 hover:text-white hover:border-white/25"
                                }`}
                              >
                                <span className="text-[10px] font-editorial-mono uppercase tracking-wider opacity-75">
                                  {day.weekday}
                                </span>
                                <span className="text-[11px] sm:text-xs font-medium mt-0.5 whitespace-nowrap">
                                  {day.shortDate}
                                </span>
                              </button>
                            );
                          })}

                          {/* 5th Slot: Custom Date Picker Toggle */}
                          <button
                            type="button"
                            onClick={() => {
                              setIsCustomDate(true);
                              if (!customDateIso && minDateIso) {
                                setCustomDateIso(minDateIso);
                                const [y, m, d] = minDateIso.split("-").map(Number);
                                const dt = new Date(y, m - 1, d);
                                setAppt({
                                  ...appt,
                                  date: dt.toLocaleDateString("en-IN", {
                                    weekday: "short",
                                    month: "short",
                                    day: "numeric",
                                  }),
                                });
                              }
                            }}
                            className={`min-h-[44px] rounded-lg px-0.5 py-1 border flex flex-col items-center justify-center leading-tight transition-colors cursor-pointer ${
                              isCustomDate
                                ? "border-[#9BD4D7] bg-[#9BD4D7]/15 text-white font-medium"
                                : "border-white/10 text-zinc-400 hover:text-white hover:border-white/25"
                            }`}
                          >
                            <Calendar className="w-3.5 h-3.5 text-[#9BD4D7] opacity-90" />
                            <span className="text-[10px] sm:text-[11px] font-medium mt-0.5 whitespace-nowrap">
                              Custom
                            </span>
                          </button>
                        </div>

                        {isCustomDate && (
                          <input
                            type="date"
                            min={minDateIso}
                            value={customDateIso}
                            onChange={(e) => {
                              const iso = e.target.value;
                              setCustomDateIso(iso);
                              if (iso) {
                                const [y, m, d] = iso.split("-").map(Number);
                                const dt = new Date(y, m - 1, d);
                                setAppt({
                                  ...appt,
                                  date: dt.toLocaleDateString("en-IN", {
                                    weekday: "short",
                                    month: "short",
                                    day: "numeric",
                                  }),
                                });
                              }
                            }}
                            aria-label="Choose custom date"
                            className="w-full min-h-[42px] rounded-lg bg-[#060606]/80 border border-[#9BD4D7]/50 px-3 py-2 text-base sm:text-sm text-white focus:outline-none focus:border-[#9BD4D7] [color-scheme:dark] transition-colors"
                          />
                        )}
                      </div>
                    )}

                    {/* Preferred Time (All 4 slots in 1 line on mobile & desktop) */}
                    <div className="space-y-1.5">
                      <span className="text-xs font-medium text-zinc-300 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#9BD4D7]" />
                        <span>Select Time ({timezone})</span>
                      </span>
                      <div className="grid grid-cols-4 gap-1 sm:gap-1.5">
                        {CONCIERGE_CONFIG.timeSlots.map((slot) => {
                          const active = appt.time === slot.label;
                          return (
                            <button
                              key={slot.label}
                              type="button"
                              onClick={() => setAppt({ ...appt, time: slot.label })}
                              className={`min-h-[40px] sm:min-h-[42px] rounded-lg px-1 py-1.5 text-[11px] sm:text-xs border whitespace-nowrap transition-colors cursor-pointer ${
                                active
                                  ? "border-[#9BD4D7] bg-[#9BD4D7]/15 text-white font-medium"
                                  : "border-white/10 text-zinc-400 hover:text-white hover:border-white/25"
                              }`}
                            >
                              {slot.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Minimal Contact Details (Side-by-side in 1 line + Progressive Optional Fields) */}
                    <div className="space-y-2 pt-2.5 border-t border-white/10">
                      <span className="text-xs font-medium text-zinc-300 block">
                        Your Details
                      </span>
                      <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                        <input
                          type="text"
                          autoComplete="name"
                          placeholder="Your Name *"
                          value={appt.name}
                          onChange={(e) => setAppt({ ...appt, name: e.target.value })}
                          className={`w-full min-h-[42px] rounded-lg px-2.5 sm:px-3 py-2 text-base sm:text-sm text-white placeholder:text-zinc-400 focus:outline-none transition-colors ${
                            appt.name.trim().length >= 2
                              ? "bg-[#9BD4D7]/[0.08] border border-[#9BD4D7]/65 focus:border-[#9BD4D7]"
                              : "bg-white/[0.06] border border-white/25 hover:border-white/50 focus:border-[#9BD4D7] focus:ring-1 focus:ring-[#9BD4D7]/30"
                          }`}
                        />
                        <input
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          placeholder="Mobile *"
                          value={appt.phone}
                          onChange={(e) => setAppt({ ...appt, phone: e.target.value })}
                          className={`w-full min-h-[42px] rounded-lg px-2.5 sm:px-3 py-2 text-base sm:text-sm text-white placeholder:text-zinc-400 focus:outline-none transition-colors ${
                            getPhoneDigits(appt.phone).length >= 10
                              ? "bg-[#9BD4D7]/[0.08] border border-[#9BD4D7]/65 focus:border-[#9BD4D7]"
                              : "bg-white/[0.06] border border-white/25 hover:border-white/50 focus:border-[#9BD4D7] focus:ring-1 focus:ring-[#9BD4D7]/30"
                          }`}
                        />
                      </div>

                      {showEmail && (
                        <div className="relative flex items-center">
                          <input
                            type="email"
                            inputMode="email"
                            autoComplete="email"
                            autoFocus
                            placeholder="Email address"
                            value={appt.email}
                            onChange={(e) => setAppt({ ...appt, email: e.target.value })}
                            className="w-full min-h-[44px] rounded-lg bg-[#060606]/80 border border-white/20 pl-3.5 pr-10 py-2.5 text-base sm:text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-[#9BD4D7]/70 transition-colors"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setShowEmail(false);
                              setAppt({ ...appt, email: "" });
                            }}
                            aria-label="Remove email"
                            className="absolute right-1 min-w-[36px] min-h-[36px] flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {showNote && (
                        <div className="relative flex items-center">
                          <input
                            type="text"
                            autoFocus
                            placeholder="Quick note (city, site, or timing)"
                            value={appt.notes}
                            onChange={(e) => setAppt({ ...appt, notes: e.target.value })}
                            className="w-full min-h-[44px] rounded-lg bg-[#060606]/80 border border-white/20 pl-3.5 pr-10 py-2.5 text-base sm:text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-[#9BD4D7]/70 transition-colors"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setShowNote(false);
                              setAppt({ ...appt, notes: "" });
                            }}
                            aria-label="Remove note"
                            className="absolute right-1 min-w-[36px] min-h-[36px] flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {(!showEmail || !showNote) && (
                        <div className="flex flex-wrap items-center gap-2">
                          {!showEmail && (
                            <button
                              type="button"
                              onClick={() => setShowEmail(true)}
                              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-white/10 bg-white/[0.03] hover:border-[#9BD4D7]/50 hover:text-white text-xs text-zinc-400 transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5 text-[#9BD4D7]" />
                              <span>Add email</span>
                            </button>
                          )}
                          {!showNote && (
                            <button
                              type="button"
                              onClick={() => setShowNote(true)}
                              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-white/10 bg-white/[0.03] hover:border-[#9BD4D7]/50 hover:text-white text-xs text-zinc-400 transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5 text-[#9BD4D7]" />
                              <span>Add note</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {sendError && (
                      <div
                        role="alert"
                        className="rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs sm:text-[13px] text-red-200 flex items-start gap-2"
                      >
                        <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                        <span>{sendError}</span>
                      </div>
                    )}

                    {/* Primary 48px CTA */}
                    <button
                      type="submit"
                      disabled={isSending}
                      className="w-full min-h-[48px] rounded-lg px-4 py-3 bg-[#9BD4D7] hover:bg-[#b2e0e2] disabled:opacity-60 text-black font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      {isSending ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Confirming...</span>
                        </>
                      ) : (
                        <>
                          <Calendar className="w-4 h-4" />
                          <span>Confirm Consultation</span>
                        </>
                      )}
                    </button>
                  </form>
                )}

                {/* Interactive FAQs */}
                {view === "faqs" && (
                  <div className="space-y-2.5">
                    {CONCIERGE_CONFIG.faqs.map((faq, idx) => {
                      const expanded = activeFaqIndex === idx;
                      return (
                        <div
                          key={faq.q}
                          className="rounded-lg border border-white/10 bg-white/[0.02] overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() => setActiveFaqIndex(expanded ? null : idx)}
                            className="w-full min-h-[48px] px-4 py-3 text-left text-sm font-medium text-white hover:bg-white/[0.04] transition-colors cursor-pointer"
                          >
                            {faq.q}
                          </button>
                          {expanded && (
                            <p className="px-4 pb-3.5 text-xs sm:text-[13px] leading-relaxed text-zinc-400 border-t border-white/5 pt-2.5">
                              {faq.a}
                            </p>
                          )}
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setView("book")}
                      className="w-full min-h-[48px] rounded-lg px-4 py-3 bg-[#9BD4D7] text-black font-semibold text-sm hover:bg-[#b2e0e2] transition-colors flex items-center justify-center gap-2 cursor-pointer mt-2"
                    >
                      <Calendar className="w-4 h-4" />
                      <span>Book a Consultation</span>
                    </button>
                  </div>
                )}

                {/* Services Explorer */}
                {view === "services" && (
                  <div className="space-y-2.5">
                    {CONCIERGE_CONFIG.services.map((srv) => (
                      <a
                        key={srv.label}
                        href={srv.href}
                        onClick={() => setIsOpen(false)}
                        className="block rounded-lg p-3.5 border border-white/10 bg-white/[0.03] hover:border-[#9BD4D7]/50 hover:bg-white/[0.07] transition-all"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-white">{srv.label}</span>
                          <ArrowUpRight className="w-4 h-4 text-[#9BD4D7]" />
                        </div>
                        <p className="text-xs sm:text-[13px] text-zinc-400 mt-1 leading-relaxed">{srv.desc}</p>
                      </a>
                    ))}
                    {onOpenContact && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsOpen(false);
                          onOpenContact();
                        }}
                        className="w-full min-h-[48px] rounded-lg px-4 py-3 border border-white/15 hover:border-[#9BD4D7] text-xs sm:text-[13px] font-editorial-mono text-zinc-200 flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <span>Open Full Inquiry Brief</span>
                        <ArrowUpRight className="w-4 h-4 text-[#9BD4D7]" />
                      </button>
                    )}
                  </div>
                )}

                {/* Confirmation State */}
                {view === "booked" && (
                  <div className="rounded-xl border border-white/20 bg-white/[0.04] p-4 space-y-4 text-center">
                    <CheckCircle2 className="w-9 h-9 text-[#9BD4D7] mx-auto" />
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-white">
                        Consultation Requested
                      </p>
                      <p className="text-xs text-zinc-300">
                        {appt.topic} · {appt.date} at {appt.time}
                      </p>
                      <p className="text-[11px] text-zinc-400 pt-1">
                        Our studio will confirm shortly on {appt.phone.trim() || appt.email.trim()}.
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          downloadAppointmentIcs({
                            title: `ARUN Architects — ${appt.topic}`,
                            description: lastSummary || formatAppointmentSummary(),
                            day: selectedDayObj,
                            hour24: selectedSlotObj.hour24,
                            minute: selectedSlotObj.minute,
                          });
                        }}
                        className="flex-1 min-h-[42px] rounded-lg px-3 py-2 border border-white/20 hover:border-[#9BD4D7] text-xs sm:text-[11px] font-editorial-mono text-zinc-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Add to Calendar</span>
                      </button>

                      <button
                        type="button"
                        onClick={resetBooking}
                        className="flex-1 min-h-[42px] rounded-lg px-3 py-2 border border-white/20 hover:border-white text-xs sm:text-[11px] font-editorial-mono uppercase tracking-wider text-white transition-colors cursor-pointer"
                      >
                        Book Another
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating Bottom-Right Buttons */}
        <div className="pointer-events-auto flex items-center gap-2 sm:gap-2.5">
          {/* Direct Business WhatsApp Chat */}
          {hasWhatsApp ? (
            <a
              href={buildWhatsAppUrl(CONCIERGE_CONFIG.whatsappGreeting)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat directly on WhatsApp"
              title="Chat on WhatsApp"
              className="group relative w-11 h-11 sm:w-12 sm:h-12 rounded-full border border-white/20 bg-[#0a0a0c]/90 backdrop-blur-xl hover:border-[#25D366]/70 text-[#25D366] shadow-[0_8px_32px_rgba(0,0,0,0.65)] flex items-center justify-center transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer"
            >
              <WhatsAppIcon className="w-5 h-5" />
              <span className="hidden sm:block pointer-events-none absolute -top-9 right-0 whitespace-nowrap rounded-md border border-white/10 bg-[#060606]/95 px-2.5 py-1 text-[10px] font-editorial-mono uppercase tracking-wider text-zinc-200 opacity-0 group-hover:opacity-100 transition-opacity">
                WhatsApp Chat
              </span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => {
                showTempNotice("Direct WhatsApp chat isn't connected in this preview yet.");
              }}
              aria-label="Chat directly on WhatsApp"
              title="Chat on WhatsApp"
              className="group relative w-11 h-11 sm:w-12 sm:h-12 rounded-full border border-white/20 bg-[#0a0a0c]/90 backdrop-blur-xl hover:border-[#25D366]/70 text-[#25D366] shadow-[0_8px_32px_rgba(0,0,0,0.65)] flex items-center justify-center transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer"
            >
              <WhatsAppIcon className="w-5 h-5" />
              <span className="hidden sm:block pointer-events-none absolute -top-9 right-0 whitespace-nowrap rounded-md border border-white/10 bg-[#060606]/95 px-2.5 py-1 text-[10px] font-editorial-mono uppercase tracking-wider text-zinc-200 opacity-0 group-hover:opacity-100 transition-opacity">
                WhatsApp Chat
              </span>
            </button>
          )}

          {/* Direct Appointment Booking Toggle */}
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            aria-label={isOpen ? "Close booking panel" : "Book a consultation slot"}
            className={`h-11 sm:h-12 rounded-full px-3.5 sm:px-5 shadow-[0_8px_32px_rgba(0,0,0,0.65)] border flex items-center gap-2 transition-all duration-300 hover:scale-[1.03] active:scale-95 cursor-pointer ${
              isOpen
                ? "bg-[#0a0a0c]/95 border-white/30 text-white"
                : "bg-[#9BD4D7] border-[#9BD4D7] text-black hover:bg-[#b2e0e2]"
            }`}
          >
            {isOpen ? (
              <>
                <X className="w-4 h-4" />
                <span className="font-semibold text-xs tracking-tight">Close</span>
              </>
            ) : (
              <>
                <Calendar className="w-4 h-4" />
                <span className="font-semibold text-xs tracking-tight">
                  {CONCIERGE_CONFIG.launcherLabel}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </>
  );
}
