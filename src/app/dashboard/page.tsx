import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { listEvents } from "@/lib/api";
import QueryProvider from "@/components/query-provider";
import Dashboard from "./dashboard";

export const metadata = { title: "My reservations" };

async function eventOptions() {
  const { data, meta } = await listEvents("", 1, 100);
  for (let page = 2; page <= meta.totalPages; page++) {
    data.push(...(await listEvents("", page, 100)).data);
  }
  return data;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ event?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");
  if (session.user.role !== "student") redirect("/staff");
  const { event } = await searchParams;
  const options = await eventOptions().catch(() => null);
  return (
    <div className="wrap page">
      <div className="eyebrow">
        <span className="accent-line" />
        Student dashboard
      </div>
      <h1>My reservations</h1>
      <QueryProvider key={session.user.id}>
        <Dashboard events={options} selectedId={Number(event)} userId={session.user.id} />
      </QueryProvider>
    </div>
  );
}
