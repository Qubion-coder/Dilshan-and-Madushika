import React, { useState, useEffect } from "react";
import { SHEETS_ENDPOINT, isEndpointConfigured } from "./config";

export default function RSVPForm() {
  const endpoint = SHEETS_ENDPOINT;

  const [attendance, setAttendance] = useState<"yes" | "no">("yes");
  const [name, setName] = useState<string>("");
  const [guestCount, setGuestCount] = useState<number>(1);

  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    // Auto-detect name from URL
    const urlParams = new URLSearchParams(window.location.search);
    const guestName = urlParams.get('guest')?.trim();
    const prefix = urlParams.get('prefix')?.trim();
    if (guestName) {
      setName(
        prefix && !guestName.toLowerCase().startsWith(prefix.toLowerCase())
          ? `${prefix} ${guestName}`
          : guestName
      );
    }
    if (prefix && (prefix.includes("&") || prefix.toLowerCase().includes("family"))) {
      setGuestCount(2);
    }
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSuccessMessage(null);
    setErrorMessage(null);

    if (!name.trim()) {
      setErrorMessage("Please enter your name.");
      return;
    }

    if (!isEndpointConfigured) {
      setErrorMessage("RSVP saving is not configured yet.");
      return;
    }

    const payload = {
      type: "rsvp",
      name: name.trim(),
      attendance,
      guestCount: attendance === "yes" ? guestCount : 0,
      source: window.location.pathname.toLowerCase().startsWith("/invitation") ? "groom_side" : "bride_side",
      submittedAt: new Date().toISOString(),
    };

    setSubmitting(true);
    try {
      await fetch(endpoint, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify(payload),
      });
      setSuccessMessage("RSVP saved. Thank you!");
    } catch {
      setErrorMessage("Could not submit RSVP. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full">
      <form onSubmit={submit} className="space-y-4 px-2">
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setAttendance("yes")}
            className={`py-3 rounded-xl text-[12px] uppercase tracking-widest font-bold border transition-colors ${attendance === "yes" ? "bg-[#C8B29E] text-white border-[#C8B29E]" : "bg-white text-zinc-400 border-zinc-200"
              }`}
          >
            Yes, I will attend
          </button>
          <button
            type="button"
            onClick={() => setAttendance("no")}
            className={`py-3 rounded-xl text-[12px] uppercase tracking-widest font-bold border transition-colors ${attendance === "no" ? "bg-zinc-700 text-white border-zinc-700" : "bg-white text-zinc-400 border-zinc-200"
              }`}
          >
            No, I cannot
          </button>
        </div>

        <div>
          <input
            value={name}
            onChange={(ev) => setName(ev.target.value)}
            placeholder="Guest Name"
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-base text-[#3D2B1F] font-serif outline-none focus:border-[#C8B29E] focus:ring-1 focus:ring-[#C8B29E]"
          />
        </div>

        {attendance === "yes" && (
          <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2">
            <span className="text-[12px] uppercase tracking-widest font-bold text-[#8B7355]">Guest Count</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setGuestCount((c) => Math.max(1, c - 1))}
                disabled={guestCount <= 1}
                aria-label="Decrease guest count"
                className="w-9 h-9 rounded-full border border-[#C8B29E] text-[#3D2B1F] text-lg font-bold flex items-center justify-center disabled:opacity-40"
              >
                −
              </button>
              <span className="serif text-2xl text-[#3D2B1F] w-6 text-center">{guestCount}</span>
              <button
                type="button"
                onClick={() => setGuestCount((c) => Math.min(10, c + 1))}
                disabled={guestCount >= 10}
                aria-label="Increase guest count"
                className="w-9 h-9 rounded-full border border-[#C8B29E] bg-[#C8B29E] text-white text-lg font-bold flex items-center justify-center disabled:opacity-40"
              >
                +
              </button>
            </div>
          </div>
        )}

        {errorMessage && <p className="text-[12px] text-red-600 font-semibold">{errorMessage}</p>}
        {successMessage && <p className="text-[12px] text-[#8B7355] font-bold">{successMessage}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-[#3D2B1F] text-white py-3.5 rounded-xl text-[12px] uppercase tracking-widest font-bold disabled:opacity-60 shadow-md transition-colors hover:bg-black mt-2"
        >
          {submitting ? "Submitting..." : "Submit RSVP"}
        </button>
      </form>
    </div>
  );
}
