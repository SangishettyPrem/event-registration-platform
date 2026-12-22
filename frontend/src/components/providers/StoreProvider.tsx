"use client";

import { useRefreshSessionMutation } from "@/store/api/auth.api";
import { useAppDispatch } from "@/store/hooks";
import { setInitialized } from "@/store/slices/auth.slice";
import { AppStore, makeStore } from "@/store/store";
import { hasSessionCookie } from "@/utils/sessionCookie";
import React, { useEffect, useRef } from "react";
import { Provider } from "react-redux";

function AuthInitializer({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const [refreshSession] = useRefreshSessionMutation();
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    if (!hasSessionCookie()) {
      dispatch(setInitialized(true));
      return;
    }
    refreshSession();
  }, [dispatch, refreshSession]);

  return <>{children}</>;
}

export default function StoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const storeRef = useRef<AppStore | null>(null);
  if (!storeRef.current) {
    storeRef.current = makeStore();
  }

  return (
    <Provider store={storeRef.current}>
      <AuthInitializer>{children}</AuthInitializer>
    </Provider>
  );
}
