"use client";

import { useEffect, useState } from "react";

// Midnight in Covington, Louisiana, on January 6.
const cutoff = Date.parse("2027-01-06T00:00:00-06:00");

export default function ChristmasInvitation({ joinUrl }: { joinUrl: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let timer: number;
    function check() {
      window.clearTimeout(timer);
      const remaining = cutoff - Date.now();
      setVisible(remaining > 0);
      if (remaining > 0) timer = window.setTimeout(check, Math.min(remaining, 86400000));
    }
    check();
    window.addEventListener("pageshow", check);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pageshow", check);
    };
  }, []);

  if (!visible) return null;
  return (
    <section aria-labelledby="christmas-title" className="bg-blue-50 px-6 py-12 md:py-16">
      <div className="mx-auto grid max-w-5xl items-center gap-9 md:grid-cols-2 md:gap-16">
        <a className="relative mx-auto block w-full max-w-md overflow-hidden rounded-2xl shadow-xl focus-visible:outline-4 focus-visible:outline-blue-700" href={joinUrl}>
          <img src="/images/home/christmas-2026.webp" width="900" height="1165" className="block w-full" alt="Become a Knight before Christmas. Join the Knights of Columbus." />
          <img src="/images/home/christmas-join.png" alt="" className="absolute left-[5.5%] top-[82%] w-[15.5%] rounded-sm" />
        </a>
        <div className="text-center md:text-left">
          <p className="text-sm font-black uppercase tracking-[0.2em] text-blue-700">St. Peter Council 12906</p>
          <h2 id="christmas-title" className="mt-4 text-4xl font-black text-blue-950 md:text-5xl">Join us this Christmas</h2>
          <p className="mt-5 text-lg leading-8 text-slate-700">From serving our parish to lending a hand to neighbors in Covington, we put our faith into practice together. We invite you to become a Knight this Christmas season.</p>
          <a href={joinUrl} className="mt-7 inline-block rounded-lg bg-yellow-500 px-8 py-4 text-lg font-black text-blue-950 hover:bg-yellow-400">Become a Knight</a>
        </div>
      </div>
    </section>
  );
}
