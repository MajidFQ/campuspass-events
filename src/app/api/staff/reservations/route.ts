import type { NextRequest } from "next/server";
import { protectedApi } from "@/lib/protected-api";

export function GET(request: NextRequest) {
  // The original midterm API already provides the staff list.
  return protectedApi(request, "staff", "/reservations");
}
