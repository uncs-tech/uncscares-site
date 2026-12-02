/* WHY: Direct Stripe Payment Link created via API — plink_1UTA63H08e8vOI0g417MWCKi.
   The ?amount= param pre-fills the donation amount in cents.
   submit_type=donate shows "Donate" on the Stripe page.
   metadata[fund]=deckthehalls tracks this campaign in our webhook/Supabase. */
const STRIPE_LINK = "https://donate.stripe.com/test_28EfZhdyK2Ie52i2ZhaEE00";

export default function DeckTheHallsPage() {
  const acceptedItems = [
    "Trees", "Ornaments", "Lights", "Garland & Wreaths",
    "Snowflake Decor", "Tree Toppers", "Stockings", "Extension Cords",
  ];

  return (
    <>
      {/* Hero — Title + CTAs */}
      <section className="bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center">
          <p className="text-sm uppercase tracking-[0.3em] text-gray-400 font-semibold mb-6">
            UNCS Cares Foundation &bull; Holiday 2026
          </p>
          <h1 className="text-6xl sm:text-7xl lg:text-8xl font-black text-[#09144a] leading-[0.95] mb-4">
            Deck the{" "}
            <span className="font-normal italic">Shelters</span>
          </h1>
          <p className="text-lg sm:text-xl text-gray-500 font-semibold tracking-wide">
            Help Us Transform Two Homeless Shelters This Holiday Season
          </p>
        </div>
      </section>

      {/* CTA Hero — Two big buttons side by side */}
      <section className="bg-gray-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-10">
            {/* Donate */}
            <a
              href={STRIPE_LINK}
              className="flex flex-col items-center group"
            >
              <div className="w-40 h-40 sm:w-48 sm:h-48 bg-[#09144a] rounded-2xl flex items-center justify-center text-white text-6xl sm:text-7xl font-black group-hover:bg-[#1c3894] transition-colors shadow-lg">
                $
              </div>
              <p className="mt-4 text-lg sm:text-xl font-black uppercase tracking-wider text-[#09144a]">
                Donate Now
              </p>
              <p className="text-sm text-gray-400 font-semibold mt-1">
                uncscares.org/decktheshelters
              </p>
            </a>

            {/* Divider */}
            <div className="flex sm:flex-col items-center gap-3 text-gray-300">
              <div className="w-12 h-px sm:w-px sm:h-16 bg-gray-300" />
              <span className="text-sm font-semibold tracking-widest uppercase">or</span>
              <div className="w-12 h-px sm:w-px sm:h-16 bg-gray-300" />
            </div>

            {/* Wish List */}
            <a
              href="/wishlist"
              className="flex flex-col items-center group"
            >
              <div className="w-40 h-40 sm:w-48 sm:h-48 bg-white border-2 border-[#09144a] rounded-2xl flex items-center justify-center text-[#09144a] text-5xl sm:text-6xl group-hover:bg-gray-50 transition-colors shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-16 h-16 sm:w-20 sm:h-20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
                </svg>
              </div>
              <p className="mt-4 text-lg sm:text-xl font-black uppercase tracking-wider text-[#09144a]">
                Shop Wish List
              </p>
              <p className="text-sm text-gray-400 font-semibold mt-1">
                uncscares.org/wishlist
              </p>
            </a>
          </div>
        </div>
      </section>

      {/* Mission — one short paragraph */}
      <section className="bg-white">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-16 text-center">
          <p className="text-xl sm:text-2xl text-gray-500 leading-relaxed">
            We&apos;re raising <strong className="text-[#09144a]">$10,000</strong> to fill two
            Broward Partnership shelters with{" "}
            <strong className="text-[#09144a]">Christmas trees, lights, garland, and decorations</strong>
            {" "}&mdash; because no one spending the holidays in a shelter should feel forgotten.
          </p>
        </div>
      </section>

      {/* Deadline */}
      <section className="bg-gray-50">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 sm:py-12 text-center">
          <p className="text-xs uppercase tracking-[0.4em] text-gray-400 font-semibold mb-2">
            Deadline
          </p>
          <p className="text-4xl sm:text-5xl font-bold text-[#09144a]">
            November 14, 2026
          </p>
        </div>
      </section>

      {/* Drop Off */}
      <section className="bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-[#09144a] text-center mb-6">
            Drop Off Decorations
          </h2>

          {/* Accepted items */}
          <div className="flex flex-wrap justify-center gap-3 mb-10">
            {acceptedItems.map((item) => (
              <span
                key={item}
                className="border border-gray-300 rounded-full px-5 py-2 text-sm font-semibold text-gray-700"
              >
                {item}
              </span>
            ))}
          </div>

          {/* Locations */}
          <div className="grid sm:grid-cols-2 gap-6 max-w-xl mx-auto">
            <div className="text-center">
              <p className="text-xl font-bold text-[#09144a] mb-1">UNCS</p>
              <p className="text-gray-500">
                1471 NE 26th St, 2nd Floor<br />
                Fort Lauderdale, FL 33305
              </p>
              <p className="text-sm text-gray-400 font-semibold mt-2">
                Mon&ndash;Fri, 9 AM &ndash; 3 PM
              </p>
            </div>
            <div className="text-center">
              <p className="text-xl font-bold text-[#09144a] mb-1">BPHI</p>
              <p className="text-gray-500">
                920 NW 7th Ave<br />
                Fort Lauderdale, FL 33311
              </p>
              <p className="text-sm text-gray-400 font-semibold mt-2">
                Mon&ndash;Fri, 9 AM &ndash; 3 PM
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Footer */}
      <section className="bg-gray-50 border-t border-gray-200">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
          <div className="grid sm:grid-cols-3 gap-6 text-center">
            <div>
              <p className="font-bold text-[#09144a]">501(c)(3) Nonprofit</p>
              <p className="text-sm text-gray-400 mt-1">
                EIN #84-4044721. Tax-deductible.
              </p>
            </div>
            <div>
              <p className="font-bold text-[#09144a]">100% Direct Impact</p>
              <p className="text-sm text-gray-400 mt-1">
                Every dollar funds shelter decorations.
              </p>
            </div>
            <div>
              <p className="font-bold text-[#09144a]">Employee-Driven</p>
              <p className="text-sm text-gray-400 mt-1">
                Organized by UNCS volunteers.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
