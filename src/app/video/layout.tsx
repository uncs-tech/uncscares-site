/* WHY: Full-screen layout that hides the site header/footer.
   Same pattern as /admin layout — fixed overlay covers everything. */
export default function VideoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[60] overflow-hidden">
      {children}
    </div>
  );
}
