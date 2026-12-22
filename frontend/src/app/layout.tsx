import React, { Suspense } from "react";
import "./globals.css";
import StoreProvider from "@/components/providers/StoreProvider";
import { Toaster } from "react-hot-toast";
import Navbar from "@/components/Navbar";

export const metadata = {
  title: "EventPulse — Event Registration Platform",
  description:
    "Discover events, reserve seats, manage waitlists, and complete ticket payments.",
};

export const instant = false;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900 font-sans">
        <StoreProvider>
          <Suspense
            fallback={
              <header className="sticky top-0 z-40 h-16 border-b border-slate-200/80 bg-white/90 backdrop-blur-md" />
            }
          >
            <Navbar />
          </Suspense>
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
            {children}
          </main>
          <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
            EventPulse Registration Platform
          </footer>
          <Toaster />
        </StoreProvider>
      </body>
    </html>
  );
}
