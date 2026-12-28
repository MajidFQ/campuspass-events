import type { NextRequest } from "next/server";
import { protectedApi } from "@/lib/protected-api";

export function GET(request: NextRequest) {
  return protectedApi(request, "student", "/v1/bookings/mine");
}
