import { Suspense } from "react";
import OrganizerEventDetailClient from "./OrganizerEventDetailClient";

export default function OrganizerEventDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-4">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white p-8" />
        </div>
      }
    >
      <OrganizerEventDetailClient />
    </Suspense>
  );
}
