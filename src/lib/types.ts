export type Role = "student" | "staff";

export interface CampusEvent {
  id: number;
  title: string;
  description: string;
  event_date: string;
  total_seats: number;
  available_seats: number;
}

export interface Catalogue {
  data: CampusEvent[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export type Status = "pending" | "confirmed" | "completed" | "cancelled";
export interface Reservation {
  id: number;
  event_id: number;
  event_title: string;
  event_date: string;
  seats: number;
  status: Status;
  created_at: string;
  student_name?: string;
  optimistic?: boolean;
}

export interface LoginResponse {
  accessToken: string;
  user: { id: number; name: string; email: string; role: Role };
}
