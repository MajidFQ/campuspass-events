import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import LoginForm from "./login-form";
import CampusTicket from "@/components/campus-ticket";

export const metadata = { title: "Sign in" };

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (session) redirect(session.user.role === "staff" ? "/staff" : "/dashboard");
  const { callbackUrl } = await searchParams;
  // Only preserve a known dashboard destination with a numeric event selection.
  const destination =
    typeof callbackUrl === "string" && /^\/dashboard\?event=[1-9]\d*$/.test(callbackUrl)
      ? callbackUrl
      : "/dashboard";
  return (
    <div className="wrap page login-page">
      <div className="panel">
        <div className="eyebrow">
          <span className="accent-line" />
          Campus account
        </div>
        <h1>Sign in</h1>
        <p>Use your student or staff account to continue.</p>
        <LoginForm destination={destination} />
      </div>
      <CampusTicket />
    </div>
  );
}
