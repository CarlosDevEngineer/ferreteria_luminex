import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth";
import { roleArea } from "@/lib/roles";
import { DashboardShell } from "./components/DashboardShell";

export const metadata: Metadata = {
  title: "Dashboard | Ferretería Luminex",
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  const area = roleArea(session.rol);

  return (
    <div className="min-h-screen bg-gray-100">
      <DashboardShell
        nombre={`${session.nombre} ${session.apellido}`}
        rol={session.rol}
        area={area}
      >
        {children}
      </DashboardShell>
    </div>
  );
}