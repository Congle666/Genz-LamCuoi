// Types khớp với backend Go Gin response envelope.

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
  error?: string;
  meta?: PaginationMeta;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export type Role = "user" | "admin" | "staff" | "leader";

export interface User {
  id: number;
  email: string;
  name: string;
  phone: string;
  address: string;
  role: Role;
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Service {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  provider: string;
  image_url: string;
  created_at: string;
  updated_at: string;
}

export interface ServiceFilter {
  category?: string;
  min_price?: number;
  max_price?: number;
  q?: string;
  sort?: "newest" | "price_asc" | "price_desc";
  page?: number;
  limit?: number;
}

export type ProjectStatus = "planning" | "confirmed" | "completed" | "cancelled";

export interface Project {
  id: number;
  user_id: number;
  project_name: string;
  wedding_date: string | null;
  location: string;
  budget: number;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
  project_services?: ProjectService[];
}

export interface ProjectService {
  id: number;
  project_id: number;
  service_id: number;
  quantity: number;
  total_price: number;
  service?: Service;
}

export interface ProjectDetail {
  project: Project;
  total_cost: number;
}

export interface Favorite {
  id: number;
  user_id: number;
  service_id: number;
  created_at: string;
  service?: Service;
}

export interface Review {
  id: number;
  service_id: number;
  user_id: number;
  user_name: string;
  rating: number;
  comment: string;
  created_at: string;
  updated_at: string;
}

export type ReviewSort = "newest" | "oldest" | "highest" | "lowest";

// ===== ADMIN =====
export interface AdminOverview {
  total_users: number;
  total_services: number;
  total_projects: number;
  total_reviews: number;
  total_favorites: number;
  expected_revenue: number;
  potential_revenue: number;
  new_users_this_month: number;
  new_projects_this_month: number;
}

export interface RevenuePoint {
  month: string;
  revenue: number;
  bookings: number;
}

export interface CategoryBreakdown {
  category: string;
  count: number;
  avg_price: number;
}

export interface StatusBreakdown {
  status: string;
  count: number;
}

export interface TopService {
  service_id: number;
  name: string;
  category: string;
  price: number;
  times_booked: number;
  total_revenue: number;
}

export interface AdminUserRow {
  id: number;
  email: string;
  name: string;
  phone: string;
  role: Role;
  projects_count: number;
  total_budget: number;
  created_at: string;
}

// ===== HR / PAYROLL =====
export type StaffRole = "user" | "admin" | "staff" | "leader";
export type TimesheetStatus = "pending" | "leader_approved" | "approved" | "rejected";

export interface Team {
  id: number;
  name: string;
  description: string;
  leader_user_id: number | null;
  leader?: User | null;
  members?: StaffProfile[];
  created_at: string;
  updated_at: string;
}

export interface StaffProfile {
  user_id: number;
  team_id: number | null;
  hourly_rate: number;
  ot_multiplier: number;
  work_start_hour: number;
  work_end_hour: number;
  bank_bin: string;
  bank_account_no: string;
  bank_account_name: string;
  joined_at: string;
  created_at: string;
  updated_at: string;
  user?: User;
  team?: Team | null;
}

export interface BankAccount {
  bank_bin: string;
  bank_account_no: string;
  bank_account_name: string;
}

export interface AppNotification {
  id: number;
  type: string;
  title: string;
  message: string;
  link: string;
  ref_id?: number;
  read: boolean;
  created_at: string;
}

export interface NotificationList {
  items: AppNotification[];
  unread_count: number;
}

export interface MyStaffProfile {
  user_id: number;
  team_id: number | null;
  hourly_rate: number;
  ot_multiplier: number;
  work_start_hour: number;
  work_end_hour: number;
  bank_bin: string;
  bank_account_no: string;
  bank_account_name: string;
}

export interface StaffInvite {
  id: number;
  token: string;
  role: "staff" | "leader";
  team_id: number | null;
  hourly_rate: number;
  ot_multiplier: number;
  work_start_hour: number;
  work_end_hour: number;
  max_uses: number;
  used_count: number;
  expires_at: string;
}

export interface Timesheet {
  id: number;
  user_id: number;
  team_id: number | null;
  work_date: string;
  clock_in: string;
  clock_out: string;
  hours_regular: number;
  hours_ot: number;
  hourly_rate_snapshot: number;
  ot_multiplier_snapshot: number;
  total_salary: number;
  note: string;
  status: TimesheetStatus;
  approved_by_user_id: number | null;
  approved_at: string | null;
  rejection_reason: string;
  created_at: string;
  updated_at: string;
  user?: User;
  team?: Team | null;
  approved_by?: User | null;
}

export interface ExpenseNote {
  id: number;
  user_id: number;
  timesheet_id: number | null;
  type: "income" | "expense";
  amount: number;
  description: string;
  occurred_at: string;
  created_at: string;
}

export interface PayrollSummary {
  user_id: number;
  user_name: string;
  hourly_rate: number;
  ot_multiplier: number;
  period_from: string;
  period_to: string;
  total_regular_hours: number;
  total_ot_hours: number;
  regular_salary: number;
  ot_salary: number;
  gross_salary: number;
  total_income: number;
  total_expense: number;
  net_salary: number;
  approved_count: number;
  pending_count: number;
  breakdown: PayrollDayItem[];
  expenses: PayrollExpenseItem[];
}

export interface PayrollExpenseItem {
  id: number;
  type: "income" | "expense";
  amount: number;
  description: string;
  occurred_at: string;
}

export interface PayrollDayItem {
  date: string;
  clock_in: string;
  clock_out: string;
  regular_hours: number;
  ot_hours: number;
  salary: number;
  status: TimesheetStatus;
  timesheet_id: number;
}

export type PeriodType = "week" | "month";

export interface PayrollOverviewItem {
  user_id: number;
  user_name: string;
  user_email: string;
  role: Role;
  team_name: string;
  hourly_rate: number;
  ot_multiplier: number;
  total_regular_hours: number;
  total_ot_hours: number;
  gross_salary: number;
  total_income: number;
  total_expense: number;
  net_salary: number;
  approved_count: number;
  pending_count: number;
  bank_bin: string;
  bank_account_no: string;
  bank_account_name: string;
  paid: boolean;
  payout_id?: number;
  paid_at?: string;
}

export interface PayrollOverview {
  period_type: PeriodType;
  period_from: string;
  period_to: string;
  items: PayrollOverviewItem[];
}

export interface Payout {
  id: number;
  user_id: number;
  period_type: PeriodType;
  period_from: string;
  period_to: string;
  gross_salary: number;
  total_income: number;
  total_expense: number;
  net_salary: number;
  bank_bin: string;
  bank_account_no: string;
  bank_account_name: string;
  note: string;
  paid_by_user_id?: number;
  paid_at: string;
  created_at: string;
  user?: User;
  paid_by?: User | null;
}
