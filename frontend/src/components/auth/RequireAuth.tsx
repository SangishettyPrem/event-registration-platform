"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/store/hooks";
import { Role } from "@/store/types/auth.types";
import Loader from "../Loader";

interface RequireAuthProps {
  children: React.ReactNode;
  allowedRoles?: Array<Role>;
}

const emptySubscribe = () => () => {};

export function RequireAuth({ children, allowedRoles }: RequireAuthProps) {
  const router = useRouter();
  const { user, accessToken, isInitialized } = useAppSelector(
    (state) => state.auth,
  );
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const isAuthenticated = Boolean(accessToken);
  const isLoadingUser = Boolean(accessToken && !user);
  const isAuthorized =
    !allowedRoles || (user ? allowedRoles.includes(user.role) : false);

  useEffect(() => {
    if (!mounted || !isInitialized || isLoadingUser) return;

    if (!isAuthenticated) {
      const currentPath =
        typeof window !== "undefined" ? window.location.pathname : "/events";
      router.replace(
        `/login?redirect=${encodeURIComponent(currentPath || "/events")}`,
      );
      return;
    }

    if (!isAuthorized) {
      router.replace("/forbidden");
    }
  }, [
    mounted,
    isInitialized,
    isLoadingUser,
    isAuthenticated,
    isAuthorized,
    router,
  ]);

  const showSkeleton = !mounted || !isInitialized || isLoadingUser;
  const shouldHideChildren = showSkeleton || !isAuthenticated || !isAuthorized;

  return (
    <>
      {showSkeleton && <Loader />}
      <div className={shouldHideChildren ? "hidden" : ""}>{children}</div>
    </>
  );
}
