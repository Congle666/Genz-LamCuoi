import type {
  AdminOverview,
  AdminUserRow,
  AuthResponse,
  CategoryBreakdown,
  ExpenseNote,
  Favorite,
  PayrollSummary,
  Project,
  ProjectDetail,
  ProjectService,
  ProjectStatus,
  RevenuePoint,
  Review,
  ReviewSort,
  Role,
  Service,
  ServiceFilter,
  StaffProfile,
  StaffInvite,
  StatusBreakdown,
  Team,
  Timesheet,
  TopService,
  User,
} from "@/types/api";
import { del, get, getWithMeta, post, put } from "./client";

// ===== AUTH =====
export const authApi = {
  register: (body: { email: string; password: string; name: string; phone?: string; address?: string; invite_token?: string }) =>
    post<AuthResponse>("/auth/register", body),
  login: (body: { email: string; password: string; invite_token?: string }) =>
    post<AuthResponse>("/auth/login", body),
  logout: () => post<{ message: string }>("/auth/logout"),
};

// ===== USERS =====
export const usersApi = {
  getProfile: () => get<User>("/users/profile"),
  updateProfile: (body: { name: string; phone?: string; address?: string }) =>
    put<User>("/users/profile", body),
  changePassword: (body: { old_password: string; new_password: string }) =>
    put<{ message: string }>("/users/change-password", body),
};

// ===== SERVICES =====
export const servicesApi = {
  list: (filters: ServiceFilter = {}) =>
    getWithMeta<Service[]>("/services", filters as Record<string, unknown>),
  get: (id: number | string) => get<Service>(`/services/${id}`),
  create: (body: Omit<Service, "id" | "created_at" | "updated_at">) =>
    post<Service>("/services", body),
  update: (id: number, body: Omit<Service, "id" | "created_at" | "updated_at">) =>
    put<Service>(`/services/${id}`, body),
  remove: (id: number) => del<{ message: string }>(`/services/${id}`),
};

// ===== PROJECTS =====
export const projectsApi = {
  list: (page = 1, limit = 10) =>
    getWithMeta<Project[]>("/projects", { page, limit }),
  get: (id: number | string) => get<ProjectDetail>(`/projects/${id}`),
  create: (body: {
    project_name: string;
    wedding_date?: string | null;
    location?: string;
    budget?: number;
    status?: string;
  }) => post<Project>("/projects", body),
  update: (
    id: number,
    body: {
      project_name: string;
      wedding_date?: string | null;
      location?: string;
      budget?: number;
      status?: string;
    }
  ) => put<Project>(`/projects/${id}`, body),
  remove: (id: number) => del<{ message: string }>(`/projects/${id}`),
  addService: (projectId: number, body: { service_id: number; quantity: number }) =>
    post<ProjectService>(`/projects/${projectId}/services`, body),
  removeService: (projectId: number, serviceId: number) =>
    del<{ message: string }>(`/projects/${projectId}/services/${serviceId}`),
};

// ===== FAVORITES =====
export const favoritesApi = {
  list: () => get<Favorite[]>("/favorites"),
  add: (serviceId: number) => post<Favorite>(`/favorites/${serviceId}`),
  remove: (serviceId: number) => del<{ message: string }>(`/favorites/${serviceId}`),
};

// ===== REVIEWS =====
export const reviewsApi = {
  list: (serviceId: number | string, sort: ReviewSort = "newest", page = 1, limit = 10) =>
    getWithMeta<Review[]>(`/services/${serviceId}/reviews`, { sort, page, limit }),
  create: (serviceId: number | string, body: { rating: number; comment?: string }) =>
    post<Review>(`/services/${serviceId}/reviews`, body),
};

// ===== ADMIN =====
export const adminApi = {
  // Stats
  overview: () => get<AdminOverview>("/admin/stats/overview"),
  revenueSeries: () => get<RevenuePoint[]>("/admin/stats/revenue"),
  categoryBreakdown: () => get<CategoryBreakdown[]>("/admin/stats/category-breakdown"),
  projectStatusBreakdown: () => get<StatusBreakdown[]>("/admin/stats/project-status"),
  topServices: () => get<TopService[]>("/admin/stats/top-services"),

  // Users
  listUsers: (page = 1, limit = 20, q?: string, role?: Role) =>
    getWithMeta<AdminUserRow[]>("/admin/users", { page, limit, q, role }),
  updateUserRole: (id: number, role: "user" | "admin" | "staff" | "leader") =>
    put<{ message: string }>(`/admin/users/${id}/role`, { role }),
  deleteUser: (id: number) => del<{ message: string }>(`/admin/users/${id}`),

  // Projects
  listProjects: (page = 1, limit = 20, status?: string, q?: string) =>
    getWithMeta<Project[]>("/admin/projects", { page, limit, status, q }),
  updateProjectStatus: (id: number, status: ProjectStatus) =>
    put<{ message: string }>(`/admin/projects/${id}/status`, { status }),
  deleteProject: (id: number) => del<{ message: string }>(`/admin/projects/${id}`),

  // Reviews
  listReviews: (page = 1, limit = 20) => getWithMeta<Review[]>("/admin/reviews", { page, limit }),
  deleteReview: (id: number) => del<{ message: string }>(`/admin/reviews/${id}`),
};

// ===== HR / PAYROLL =====
export const payrollApi = {
  // Admin
  listTeams: () => get<Team[]>("/admin/teams"),
  createTeam: (body: { name: string; description?: string; leader_user_id?: number | null }) =>
    post<Team>("/admin/teams", body),
  updateTeam: (id: number, body: { name: string; description?: string; leader_user_id?: number | null }) =>
    put<Team>(`/admin/teams/${id}`, body),
  deleteTeam: (id: number) => del<{ message: string }>(`/admin/teams/${id}`),

  listStaffProfiles: () => get<StaffProfile[]>("/admin/staff-profiles"),
  upsertStaffProfile: (body: {
    user_id: number;
    team_id?: number | null;
    hourly_rate: number;
    ot_multiplier?: number;
    work_start_hour?: number;
    work_end_hour?: number;
  }) => post<StaffProfile>("/admin/staff-profiles", body),
  deleteStaffProfile: (userId: number) => del<{ message: string }>(`/admin/staff-profiles/${userId}`),
  createStaffInvite: (body: {
    role: "staff" | "leader";
    team_id?: number | null;
    hourly_rate: number;
    ot_multiplier?: number;
    work_start_hour?: number;
    work_end_hour?: number;
    max_uses?: number;
    expires_in_days?: number;
  }) => post<StaffInvite>("/admin/staff-invites", body),

  // Timesheets (staff/leader/admin)
  listWorkTeams: () => get<Team[]>("/work-teams"),
  listTeamMembers: () => get<StaffProfile[]>("/team-members"),
  listTimesheets: (params?: { from?: string; to?: string; status?: string; user_id?: number; team_id?: number; for_user_id?: number }) =>
    get<Timesheet[]>("/timesheets", params as Record<string, unknown>),
  createTimesheet: (
    body: { work_date: string; clock_in: string; clock_out: string; team_id?: number | null; hours_ot?: number; note?: string },
    forUserId?: number
  ) => post<Timesheet>(`/timesheets${forUserId ? `?for_user_id=${forUserId}` : ""}`, body),
  updateTimesheet: (id: number, body: { work_date: string; clock_in: string; clock_out: string; team_id?: number | null; hours_ot?: number; note?: string }) =>
    put<Timesheet>(`/timesheets/${id}`, body),
  deleteTimesheet: (id: number) => del<{ message: string }>(`/timesheets/${id}`),
  approveTimesheet: (id: number) => put<Timesheet>(`/timesheets/${id}/approve`),
  rejectTimesheet: (id: number, reason: string) => put<Timesheet>(`/timesheets/${id}/reject`, { reason }),

  // Payroll summary
  payrollSummary: (params?: { user_id?: number; from?: string; to?: string }) =>
    get<PayrollSummary>("/payroll/summary", params as Record<string, unknown>),

  // Expense notes
  listExpenses: (params?: { from?: string; to?: string; user_id?: number }) =>
    get<ExpenseNote[]>("/expense-notes", params as Record<string, unknown>),
  createExpense: (body: { timesheet_id?: number | null; type: "income" | "expense"; amount: number; description?: string; occurred_at: string }) =>
    post<ExpenseNote>("/expense-notes", body),
  deleteExpense: (id: number) => del<{ message: string }>(`/expense-notes/${id}`),
};
