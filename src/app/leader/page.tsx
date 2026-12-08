"use client";

/* WHY: Dedicated /leader route so the leader device doesn't need to type
   query params (?sync&leader). Especially useful for TVs and tablets
   where typing special characters is difficult. */

import { HolidayPartySlideshowWithMode } from "@/app/holiday-party/page";

export default function LeaderPage() {
  return <HolidayPartySlideshowWithMode mode="leader" />;
}
