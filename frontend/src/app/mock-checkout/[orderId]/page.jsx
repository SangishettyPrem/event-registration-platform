import { Suspense } from "react";
import MockCheckoutClient from "./MockCheckoutClient";

export default function MockCheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[45vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
        </div>
      }
    >
      <MockCheckoutClient />
    </Suspense>
  );
}
