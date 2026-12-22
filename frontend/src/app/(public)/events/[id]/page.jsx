import { Suspense } from "react";
import EventDetailClient from "./EventDetailClient";

export default function EventDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[45vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
        </div>
      }
    >
      <EventDetailClient />
    </Suspense>
  );
}
