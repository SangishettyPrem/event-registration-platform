import { RequireAuth } from "@/components/auth/RequireAuth";

export const instant = false;

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RequireAuth allowedRoles={["ORGANIZER"]}>{children}</RequireAuth>;
}
