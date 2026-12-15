import type { Metadata } from "next";
import { AuthPortal } from "@/components/auth/auth-portal";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Zytrixtoken workspace.",
};

export default function LoginPage() {
  return <AuthPortal key="signin" mode="signin" />;
}
