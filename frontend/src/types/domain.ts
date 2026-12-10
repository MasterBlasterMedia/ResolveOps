export type Role = "ADMIN" | "MANAGER" | "TECHNICIAN" | "EMPLOYEE" | "DEMO";
export interface SessionUser {
  id: number;
  email: string;
  displayName: string;
  role: Role;
  departmentId: number | null;
}
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
}
export type Priority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type TicketStatus =
  | "OPEN"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "PENDING"
  | "RESOLVED"
  | "CLOSED"
  | "REOPENED";
export interface Ticket {
  id: number;
  title: string;
  description: string;
  category: string;
  priority: Priority;
  status: TicketStatus;
  requesterId: number;
  assigneeId: number | null;
  departmentId: number;
  assetId: number | null;
  incidentId: number | null;
  responseDueAt: string;
  resolutionDueAt: string;
  respondedAt: string | null;
  resolvedAt: string | null;
  resolution: string;
  escalated: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}
export interface DirectoryEntry {
  id: number;
  display_name: string;
  role: Role;
  department_id: number;
}
export type DataRecord = Record<string, string | number | boolean | null>;
export interface ChartPoint {
  name: string;
  value: number;
  resolved?: number;
  expired_warranties?: number;
  average_age_days?: number;
}
export interface DashboardData {
  metrics: Record<string, number | null>;
  volume: ChartPoint[];
  priorities: ChartPoint[];
  departments: ChartPoint[];
  workload: ChartPoint[];
  activity: DataRecord[];
  incidents?: ChartPoint[];
  assets?: ChartPoint[];
  asset_lifecycle?: ChartPoint[];
}
export const staff = (role: Role) =>
  ["ADMIN", "MANAGER", "TECHNICIAN"].includes(role);
export const manager = (role: Role) => ["ADMIN", "MANAGER"].includes(role);
export const label = (value: unknown) =>
  String(value ?? "—")
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
