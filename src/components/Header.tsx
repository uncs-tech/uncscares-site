"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

/* WHY: Nav structure from Emma's Digital Brand Book (Dec 2026), page 7 mockup.
   "Home, About, Our Impact, Event, Get Involved" + Donate Now CTA.
   Montserrat for all nav text per brand book section 4. */
const navLinks = [
  { href: "/about", label: "About" },
  { href: "/drives", label: "Our Impact" },
  { href: "/", label: "Event" },
  { href: "/contact", label: "Get Involved" },
  { href: "/donate", label: "Donate" },
];

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-[#D3DFEE]">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16 sm:h-20">
          {/* Logo / Wordmark */}
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/images/logo/uncs-cares-color.svg"
              alt="UNCS Cares Foundation"
              width={140}
              height={105}
              className="h-10 sm:h-12 w-auto"
              priority
            />
          </Link>

          {/* Desktop Nav — Montserrat, uppercase eyebrow labels per brand book */}
          <nav className="hidden md:flex items-center gap-7">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#526584] hover:text-[#101B56] transition-colors duration-200"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/donate"
              className="donate-pulse inline-flex items-center px-5 py-2.5 bg-[#101B56] text-white text-[11px] font-semibold uppercase tracking-[0.15em] rounded-[2px] hover:bg-[#194BFF] transition-colors duration-200"
            >
              Donate Now
            </Link>
          </nav>

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 text-[#526584]"
            aria-label="Toggle menu"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              {mobileOpen ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile Nav */}
        {mobileOpen && (
          <nav className="md:hidden pb-4 border-t border-[#D3DFEE] pt-4">
            <div className="flex flex-col gap-3">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-medium uppercase tracking-[0.1em] text-[#526584] hover:text-[#101B56] px-2 py-1"
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/donate"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center px-5 py-2.5 bg-[#101B56] text-white font-semibold uppercase tracking-[0.15em] text-sm rounded-[2px] hover:bg-[#194BFF] transition-colors duration-200 mt-2"
              >
                Donate Now
              </Link>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
