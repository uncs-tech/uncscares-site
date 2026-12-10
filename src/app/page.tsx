import Image from "next/image";
import Link from "next/link";

/* WHY: Approved copy from Emma's Digital Brand Book (Dec 2026).
   "23rd Annual UNCS Holiday Bicycle and Toy Drive"
   "Every Gift Puts Joy in Motion" — campaign hero headline.
   "Putting Joy in Motion, One Bike at a Time" — tagline.
   All donation amounts verified against existing Stripe links. */

/* ---------- SVG Icons for drive cards ---------- */
/* WHY: Brand book section 8 — "Remove emojis. Use consistent custom SVG line icons.
   Navy on light and silver-blue on dark." */
function BicycleIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/>
      <path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM12 17.5V14l-3-3 4-3 2 3h3"/>
    </svg>
  );
}

function BackpackIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10H4V10z"/>
      <path d="M9 6V4a3 3 0 0 1 6 0v2"/><path d="M8 14h8"/><path d="M8 18h8"/>
    </svg>
  );
}

function UtensilsIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/>
      <path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"/>
    </svg>
  );
}

function GraduationIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/>
    </svg>
  );
}

function ShoeIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 18h20v2H2z"/><path d="M4 18v-4l3-6h2l1 3h4l6 3v4"/>
    </svg>
  );
}

function HeartIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
    </svg>
  );
}

/* ---------- Drive card data ---------- */
/* WHY: 6 drives from Emma's brand book p6 mockup. Holiday Bicycle featured first.
   Amounts verified against existing Stripe/donate page. SVG icons per section 8. */
const drives = [
  {
    name: "Holiday Bicycle & Toy Drive",
    description:
      "Brand-new bicycles, helmets, and toys for children in underserved communities throughout Broward County. Our biggest and most beloved annual drive — 23 years running.",
    amount: "Bikes starting at $350 · Toys starting at $50",
    icon: BicycleIcon,
    season: "Winter",
    featured: true,
  },
  {
    name: "Back to School Drive",
    description:
      "Backpacks filled with school supplies for children without stable housing — giving every child the tools they need to start the year prepared and confident.",
    amount: "Starting at $50",
    icon: BackpackIcon,
    season: "Summer",
    featured: false,
  },
  {
    name: "Thanksgiving Dinner Drive",
    description:
      "Complete holiday meals for families served by Broward Partnership for the Homeless. No family should sit down to an empty table during the holidays.",
    amount: "Starting at $250",
    icon: UtensilsIcon,
    season: "Fall",
    featured: false,
  },
  {
    name: "Destination Dorm",
    description:
      "College essentials — bedding, supplies, toiletries — for graduating seniors experiencing homelessness. Helping them begin their next chapter with dignity.",
    amount: "Starting at $25",
    icon: GraduationIcon,
    season: "Spring",
    featured: false,
  },
  {
    name: "4EveryKid Shoes",
    description:
      "New shoes for children in need across our community — because every child deserves to walk with confidence, comfort, and pride.",
    amount: "Year-round",
    icon: ShoeIcon,
    season: "Year-Round",
    featured: false,
  },
  {
    name: "General Fund",
    description:
      "Not sure which drive to support? Let us direct your gift where it\u2019s needed most. The General Fund fuels all seven annual drives and emergency community needs.",
    amount: "Any amount · Tax-deductible",
    icon: HeartIcon,
    season: "Year-Round",
    featured: false,
  },
];

/* ---------- Impact stats ---------- */
/* WHY: Stats from Emma's brand book p7 mockup. "22+ years, 10,000+ bikes,
   25,000+ helmets & locks, Countless lives changed." Verified against
   existing site copy (was "20+ years" — updated to 22+ per brand book). */
const stats = [
  { value: "22+", label: "Years of Giving Joy" },
  { value: "10,000+", label: "Bikes Donated to Local Kids" },
  { value: "25,000+", label: "Helmets & Locks Provided" },
  { value: "Countless", label: "Lives & Futures Changed" },
];

/* ---------- "Every Gift Puts Joy in Motion" ways to give ---------- */
/* WHY: From brand book p7 bottom section. 4 ways: Donate a Bicycle,
   Donate Toys, Monetary Gift, Volunteer. */
const waysToGive = [
  {
    title: "Donate a Bicycle",
    description: "Give the gift of freedom. New bikes in any size — with helmets — delivered directly to children across South Florida by our team.",
    cta: "Donate a Bike",
    ctaHref: "/donate",
    amount: "Starting at $350",
    icon: BicycleIcon,
  },
  {
    title: "Donate Toys",
    description: "New, unwrapped toys for children ages 0\u201316. Drop off at our Fort Lauderdale office or coordinate a pickup directly with our team.",
    cta: "Coordinate Drop-Off",
    ctaHref: "/contact",
    amount: "Starting at $50",
    icon: HeartIcon,
  },
  {
    title: "Monetary Gift",
    description: "100% of your donation goes directly to bicycles, helmets, and toys. Zero overhead. Pure impact. Every dollar stays right here in our community.",
    cta: "Give Now",
    ctaHref: "/donate",
    amount: "Any amount · Tax-deductible",
    icon: HeartIcon,
  },
  {
    title: "Volunteer",
    description: "Join our team on distribution day — assemble bikes, wrap toys, and help deliver them directly to children across Broward County.",
    cta: "Sign Up to Volunteer",
    ctaHref: "/contact",
    amount: "100% Employee-Driven",
    icon: HeartIcon,
  },
];

export default function Home() {
  return (
    <>
      {/* ========== HERO ========== */}
      {/* WHY: Brand book section 5 — "Full-width photographic winter wonderland
         background. Calm central area. Real HTML text, not embedded."
         Using midnight navy bg until actual winter wonderland photo assets
         are provided. Brand book: "Request missing assets instead of
         improvising inferior substitutes." */}
      <section className="bg-[#080F30]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#A4C5E8] mb-6">
            In Honor of Our 25th Anniversary
          </p>
          <h1 className="font-[family-name:var(--font-cinzel)] text-4xl sm:text-6xl lg:text-7xl font-bold text-white leading-tight mb-4">
            Holiday Bicycle<br />
            <span className="text-[#A4C5E8]">&amp; Toy Drive</span>
          </h1>
          <p className="font-[family-name:var(--font-great-vibes)] text-2xl sm:text-3xl text-[#A4C5E8] mb-8">
            Join us in giving joy on wheels!
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/donate"
              className="donate-pulse inline-flex items-center justify-center px-8 py-3.5 bg-[#101B56] text-white font-semibold uppercase tracking-[0.15em] text-sm rounded-[2px] hover:bg-[#194BFF] transition-colors duration-200 border border-[#A4C5E8]/30"
            >
              Donate Now
            </Link>
            <Link
              href="/drives"
              className="inline-flex items-center justify-center px-8 py-3.5 border border-[#A4C5E8]/30 text-white font-medium uppercase tracking-[0.15em] text-sm rounded-[2px] hover:bg-white/10 transition-colors duration-200"
            >
              View All Drives
            </Link>
          </div>
          <p className="mt-8 text-xs text-[#A4C5E8]/50">
            UNCS Cares Foundation &middot; 501(c)(3) Nonprofit &middot; All
            donations are tax-deductible
          </p>
        </div>
      </section>

      {/* ========== IMPACT STATS ========== */}
      {/* WHY: Brand book p7 "Our Impact" bar — 4 stats in a row. */}
      <section className="bg-white border-b border-[#D3DFEE]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <p className="text-center text-[11px] font-semibold uppercase tracking-[0.3em] text-[#526584] mb-8">
            Our Impact
          </p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="text-3xl sm:text-4xl font-bold text-[#101B56] font-[family-name:var(--font-playfair)]">
                  {stat.value}
                </p>
                <p className="mt-1 text-sm text-[#526584]">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========== FEATURED DRIVES ========== */}
      {/* WHY: Brand book p6 — 6 drive cards. "Replace emojis with consistent SVG
         line icons. Cards: thin borders, restrained shadows, 4px corners, generous
         padding, serif titles, aligned bottom buttons." Featured card gets navy bg. */}
      <section className="bg-[#FAFCFF]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-[#101B56] font-[family-name:var(--font-playfair)]">
              Our Annual Drives
            </h2>
            <p className="mt-3 text-[#526584] max-w-2xl mx-auto">
              Year-round, our team organizes drives that directly support
              families experiencing homelessness and hardship.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {drives.map((drive) => {
              const Icon = drive.icon;
              return (
                <div
                  key={drive.name}
                  className={`rounded-[4px] border p-6 flex flex-col ${
                    drive.featured
                      ? "bg-[#080F30] border-[#A4C5E8]/20 text-white"
                      : "bg-white border-[#D3DFEE] text-[#101B56]"
                  }`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <span className={`text-[10px] font-semibold uppercase tracking-[0.2em] px-2 py-1 rounded-[2px] ${
                      drive.featured
                        ? "bg-[#194BFF]/20 text-[#A4C5E8]"
                        : "bg-[#EAF2FC] text-[#526584]"
                    }`}>
                      {drive.featured ? "Featured — Holiday Drive 2026" : drive.season}
                    </span>
                    <Icon className={`w-8 h-8 flex-shrink-0 ${
                      drive.featured ? "text-[#A4C5E8]" : "text-[#101B56]"
                    }`} />
                  </div>
                  <h3 className={`text-lg font-semibold mb-2 font-[family-name:var(--font-playfair)] ${
                    drive.featured ? "text-white" : "text-[#101B56]"
                  }`}>
                    {drive.name}
                  </h3>
                  <p className={`text-sm leading-relaxed mb-6 flex-1 ${
                    drive.featured ? "text-[#A4C5E8]" : "text-[#526584]"
                  }`}>
                    {drive.description}
                  </p>
                  <div className="mt-auto">
                    <p className={`text-xs font-semibold uppercase tracking-[0.1em] mb-3 ${
                      drive.featured ? "text-[#A4C5E8]/70" : "text-[#526584]/70"
                    }`}>
                      {drive.amount}
                    </p>
                    <Link
                      href="/donate"
                      className={`inline-flex items-center justify-center w-full px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.15em] rounded-[2px] transition-colors duration-200 ${
                        drive.featured
                          ? "bg-white text-[#101B56] hover:bg-[#EAF2FC]"
                          : "bg-[#101B56] text-white hover:bg-[#194BFF]"
                      }`}
                    >
                      {drive.featured ? "Donate to This Drive" : "Give Now"}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ========== EVERY GIFT PUTS JOY IN MOTION ========== */}
      {/* WHY: Brand book p7 bottom — "Every Gift Puts Joy in Motion" section
         with 4 ways to give: Bicycle, Toys, Monetary, Volunteer. */}
      <section className="bg-[#080F30]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-white font-[family-name:var(--font-playfair)]">
              Every Gift Puts
            </h2>
            <p className="font-[family-name:var(--font-great-vibes)] text-3xl sm:text-4xl text-[#A4C5E8] mt-1">
              Joy in Motion
            </p>
            <p className="mt-4 text-[#A4C5E8] max-w-xl">
              There are many ways to make a difference this holiday season. No
              contribution is too small — every bicycle, every toy, every dollar goes
              directly to a child in South Florida.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {waysToGive.map((way) => {
              const Icon = way.icon;
              return (
                <div
                  key={way.title}
                  className="bg-white/5 border border-[#A4C5E8]/15 rounded-[4px] p-6 flex flex-col"
                >
                  <Icon className="w-10 h-10 text-[#A4C5E8] mb-4" />
                  <h3 className="text-lg font-semibold text-white font-[family-name:var(--font-playfair)] mb-2">
                    {way.title}
                  </h3>
                  <p className="text-sm text-[#A4C5E8] leading-relaxed mb-6 flex-1">
                    {way.description}
                  </p>
                  <div className="mt-auto">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#A4C5E8]/50 mb-3">
                      {way.amount}
                    </p>
                    <Link
                      href={way.ctaHref}
                      className="inline-flex items-center justify-center w-full px-4 py-2.5 bg-white text-[#101B56] text-xs font-semibold uppercase tracking-[0.15em] rounded-[2px] hover:bg-[#EAF2FC] transition-colors duration-200"
                    >
                      {way.cta}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ========== ABOUT / MISSION ========== */}
      <section className="bg-white">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#101B56] font-[family-name:var(--font-playfair)]">
                Employee-Driven. Community-Focused.
              </h2>
              <p className="mt-6 text-[#526584] leading-relaxed">
                UNCS Cares Foundation isn&apos;t your typical nonprofit. We&apos;re
                powered by the employees of UNCS who volunteer their time, energy,
                and resources to make a direct impact in our community.
              </p>
              <p className="mt-4 text-[#526584] leading-relaxed">
                From packing backpacks for kids heading back to school, to
                delivering Thanksgiving dinners, to putting brand-new bicycles
                under the tree — every drive is hands-on, personal, and
                meaningful.
              </p>
              <div className="mt-8">
                <Link
                  href="/about"
                  className="inline-flex items-center px-6 py-3 bg-[#101B56] text-white font-semibold uppercase tracking-[0.15em] text-xs rounded-[2px] hover:bg-[#194BFF] transition-colors duration-200"
                >
                  Learn More About Us
                </Link>
              </div>
            </div>

            {/* Community photo with quote overlay */}
            <div className="relative rounded-[4px] overflow-hidden min-h-[320px]">
              <Image
                src="https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?w=800&q=80&fit=crop"
                alt="Volunteers joining hands in a circle, symbolizing community unity"
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              <div className="absolute inset-0 bg-[#080F30]/75" />
              <div className="relative p-8 sm:p-12 flex flex-col justify-end h-full">
                <blockquote className="text-lg sm:text-xl text-white font-medium italic leading-relaxed font-[family-name:var(--font-playfair)]">
                  &ldquo;A nonprofit is as strong as the community that holds it
                  up. Together, we can make the maximum positive effort for our
                  neighbors.&rdquo;
                </blockquote>
                <p className="mt-4 text-sm text-[#A4C5E8] font-medium">
                  — Brett Rose, CEO
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========== CTA BANNER ========== */}
      {/* WHY: Brand book p7 — "Be Part of the Magic" section.
         "Your donation fuels joy, hope, and brighter futures for
         children in our community." */}
      <section className="bg-[#101B56]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-14 sm:py-16 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#A4C5E8]/70 mb-4">
            Be Part of the Magic
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-white font-[family-name:var(--font-playfair)]">
            Every Dollar Makes a Difference
          </h2>
          <p className="mt-3 text-[#A4C5E8] max-w-xl mx-auto">
            Your donation fuels joy, hope, and brighter futures for
            children in our community.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/donate"
              className="donate-pulse inline-flex items-center justify-center px-8 py-3.5 bg-white text-[#101B56] font-semibold uppercase tracking-[0.15em] text-sm rounded-[2px] hover:bg-[#EAF2FC] transition-colors duration-200"
            >
              Donate Now
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center px-8 py-3.5 border border-[#A4C5E8]/30 text-white font-medium uppercase tracking-[0.15em] text-sm rounded-[2px] hover:bg-white/10 transition-colors duration-200"
            >
              Get Involved
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
