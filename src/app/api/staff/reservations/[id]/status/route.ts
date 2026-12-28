import { type NextRequest, NextResponse } from "next/server";
import { protectedApi } from "@/lib/protected-api";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[1-9]\d*$/.test(id))
    return NextResponse.json({ error: "Invalid reservation ID." }, { status: 422 });
  return protectedApi(request, "staff", "/v1/bookings/" + id + "/status");
}
