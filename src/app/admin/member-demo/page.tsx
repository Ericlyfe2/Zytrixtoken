import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/server/api";
import { MemberProfileDemo } from "@/components/app/admin/member-profile-demo";

export const metadata: Metadata = {
  title: "Member profile preview",
  description: "Static preview of the member profile panel.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function MemberDemoPage() {
  try {
    await requireAdmin();
  } catch {
    redirect("/admin/login");
  }
  return <MemberProfileDemo />;
}
