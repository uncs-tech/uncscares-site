"use client";

/* WHY: Dedicated /sync route so follower screens (TVs, tablets) don't need
   to type query params (?sync). "Webpage not available" errors were caused
   by devices mishandling the ?sync query param in the URL bar. */

import { HolidayPartySlideshowWithMode } from "@/app/holiday-party/page";

export default function SyncPage() {
  return <HolidayPartySlideshowWithMode mode="follower" />;
}
