"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/store/hooks";

export function RedirectIfAuthenticated({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { accessToken, isInitialized } = useAppSelector((state) => state.auth);

  useEffect(() => {
    if (isInitialized && accessToken) {
      const params = new URLSearchParams(window.location.search);
      const redirectTo = params.get("redirect") || "/events";
      const isSafeRedirect =
        redirectTo.startsWith("/") && !redirectTo.startsWith("//");

      router.replace(isSafeRedirect ? redirectTo : "/events");
    }
  }, [isInitialized, accessToken, router]);

  const shouldHide = isInitialized && Boolean(accessToken);

  return <div className={shouldHide ? "hidden" : ""}>{children}</div>;
}
