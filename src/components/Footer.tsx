import Image from "next/image";
import Link from "next/link";

/* WHY: Footer structure from Emma's Digital Brand Book (Dec 2026), page 7 mockup.
   Midnight navy bg (#080F30). 4-column grid: Brand, Navigate, Our Drives, Contact.
   Social icons (Facebook, Instagram, Email). Montserrat body, Playfair headings.
   "Putting Joy in Motion, One Bike at a Time" tagline per brand book. */

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#080F30] text-white">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Image
              src="/images/logo/uncs-cares-white.png"
              alt="UNCS Cares Foundation"
              width={160}
              height={120}
              className="h-14 w-auto mb-4"
            />
            <p className="text-sm text-[#A4C5E8] leading-relaxed font-[family-name:var(--font-playfair)] italic">
              Putting Joy in Motion, One Bike at a Time.
            </p>
            <p className="text-sm text-[#A4C5E8]/70 mt-3 leading-relaxed">
              501(c)(3) Nonprofit &middot; EIN #84-4044721
              <br />
              All donations are tax-deductible.
            </p>
          </div>

          {/* Navigate */}
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4CFDE] mb-5">
              Navigate
            </h4>
            <ul className="space-y-2.5">
              {[
                { href: "/", label: "Home" },
                { href: "/about", label: "About Us" },
                { href: "/drives", label: "Our Impact" },
                { href: "/", label: "Event" },
                { href: "/contact", label: "Get Involved" },
                { href: "/donate", label: "Donate" },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-[#A4C5E8] hover:text-white transition-colors duration-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Our Drives */}
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4CFDE] mb-5">
              Our Drives
            </h4>
            <ul className="space-y-2.5">
              {[
                { href: "/drives", label: "Holiday Bicycle & Toy Drive" },
                { href: "/drives", label: "Back to School" },
                { href: "/drives", label: "Thanksgiving Dinner" },
                { href: "/drives", label: "Destination Dorm" },
                { href: "/drives", label: "4EveryKid Shoes" },
                { href: "/decktheshelters", label: "Deck the Shelters" },
                { href: "/donate", label: "General Fund" },
              ].map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-[#A4C5E8] hover:text-white transition-colors duration-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4CFDE] mb-5">
              Contact
            </h4>
            <address className="not-italic text-sm text-[#A4C5E8] space-y-2">
              <p>1471 NE 26th Street</p>
              <p>Second Floor</p>
              <p>Fort Lauderdale, FL 33305</p>
              <p className="pt-2">
                <a
                  href="tel:+19545243325"
                  className="hover:text-white transition-colors duration-200"
                >
                  (954) 524-3325
                </a>
              </p>
              <p>
                <a
                  href="mailto:support@uncscares.org"
                  className="hover:text-white transition-colors duration-200"
                >
                  support@uncscares.org
                </a>
              </p>
              <p className="text-xs text-[#A4C5E8]/40 mt-1">
                Mon&ndash;Fri &middot; 9 AM &ndash; 5 PM EST
              </p>
            </address>

            {/* Social icons — per brand book p7, silver-blue on dark */}
            <div className="flex items-center gap-3 mt-5">
              <a
                href="#"
                className="w-8 h-8 rounded-full border border-[#A4C5E8]/30 flex items-center justify-center text-[#A4C5E8] hover:text-white hover:border-white/50 transition-colors duration-200"
                aria-label="Facebook"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>
                </svg>
              </a>
              <a
                href="#"
                className="w-8 h-8 rounded-full border border-[#A4C5E8]/30 flex items-center justify-center text-[#A4C5E8] hover:text-white hover:border-white/50 transition-colors duration-200"
                aria-label="Instagram"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5"/>
                  <circle cx="12" cy="12" r="4"/>
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>
                </svg>
              </a>
              <a
                href="mailto:support@uncscares.org"
                className="w-8 h-8 rounded-full border border-[#A4C5E8]/30 flex items-center justify-center text-[#A4C5E8] hover:text-white hover:border-white/50 transition-colors duration-200"
                aria-label="Email"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="4" width="20" height="16" rx="2"/>
                  <polyline points="2,6 12,14 22,6"/>
                </svg>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 pt-8 border-t border-[#A4C5E8]/15 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-xs text-[#A4C5E8]/50">
            &copy; {currentYear} UNCS Cares Foundation. All rights reserved.
          </p>
          <div className="flex flex-wrap gap-6">
            <Link
              href="/privacy"
              className="text-xs text-[#A4C5E8]/50 hover:text-white transition-colors duration-200"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="text-xs text-[#A4C5E8]/50 hover:text-white transition-colors duration-200"
            >
              Terms &amp; Conditions
            </Link>
            <Link
              href="/refund-policy"
              className="text-xs text-[#A4C5E8]/50 hover:text-white transition-colors duration-200"
            >
              Refund Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
