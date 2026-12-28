import { Suspense } from "react";
import EditEventClient from "./EditEventClient";

export default function EditEventPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="h-8 w-48 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white p-8" />
        </div>
      }
    >
      <EditEventClient />
    </Suspense>
  );
}
