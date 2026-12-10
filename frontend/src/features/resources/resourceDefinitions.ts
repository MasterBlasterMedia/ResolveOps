import type { Role } from "../../types/domain";
export interface FieldDefinition {
  name: string;
  source?: string;
  label: string;
  type?:
    | "text"
    | "number"
    | "date"
    | "multiline"
    | "select"
    | "boolean"
    | "holidays";
  options?: string[];
  lookup?: "users" | "staff" | "departments";
  required?: boolean;
  default?: string;
  max?: number;
}
export interface ResourceDefinition {
  title: string;
  description: string;
  singular: string;
  writeRoles: Role[];
  columns: { key: string; title: string; status?: boolean }[];
  fields: FieldDefinition[];
  list?: boolean;
  readRoles?: Role[];
  idKey?: string;
}
const title: FieldDefinition = {
  name: "title",
  label: "Title",
  required: true,
  max: 180,
};
const description: FieldDefinition = {
  name: "description",
  label: "Description",
  type: "multiline",
  required: true,
  max: 10000,
};
const admin: Role[] = ["ADMIN"];
const staff: Role[] = ["ADMIN", "MANAGER", "TECHNICIAN"];
export const resources: Record<string, ResourceDefinition> = {
  assets: {
    title: "IT asset inventory",
    description: "Know what you own, who uses it, and what needs attention.",
    singular: "asset",
    writeRoles: staff,
    columns: [
      { key: "asset_tag", title: "Asset tag" },
      { key: "model", title: "Model" },
      { key: "type", title: "Type", status: true },
      { key: "assigned_name", title: "Assigned employee" },
      { key: "department_name", title: "Department" },
      { key: "status", title: "Status", status: true },
    ],
    fields: [
      {
        name: "assetTag",
        source: "asset_tag",
        label: "Asset tag",
        required: true,
        max: 40,
      },
      {
        name: "type",
        label: "Asset type",
        type: "select",
        options: [
          "LAPTOP",
          "DESKTOP",
          "SERVER",
          "NETWORK",
          "MOBILE",
          "LICENSE",
          "PERIPHERAL",
        ],
        default: "LAPTOP",
      },
      { name: "manufacturer", label: "Manufacturer", required: true, max: 100 },
      { name: "model", label: "Model", required: true, max: 100 },
      {
        name: "serialNumber",
        source: "serial_number",
        label: "Serial number",
        required: true,
        max: 100,
      },
      {
        name: "departmentId",
        source: "department_id",
        label: "Department",
        lookup: "departments",
        required: true,
      },
      {
        name: "assignedUserId",
        source: "assigned_user_id",
        label: "Assigned employee",
        lookup: "users",
      },
      {
        name: "status",
        label: "Asset status",
        type: "select",
        options: ["AVAILABLE", "ASSIGNED", "MAINTENANCE", "RETIRED"],
        default: "AVAILABLE",
      },
      {
        name: "purchaseDate",
        source: "purchase_date",
        label: "Purchase date",
        type: "date",
        required: true,
      },
      {
        name: "warrantyExpiration",
        source: "warranty_expiration",
        label: "Warranty expiration",
        type: "date",
      },
      {
        name: "maintenanceNote",
        label: "Maintenance or assignment note",
        type: "multiline",
        max: 1000,
      },
    ],
  },
  incidents: {
    title: "Incident command",
    description:
      "Coordinate response, restore service, and learn from every incident.",
    singular: "incident",
    writeRoles: staff,
    readRoles: [...staff, "DEMO"],
    columns: [
      { key: "id", title: "Incident" },
      { key: "title", title: "Summary" },
      { key: "severity", title: "Severity", status: true },
      { key: "status", title: "Stage", status: true },
      { key: "owner_name", title: "Owner" },
      { key: "affected_systems", title: "Affected systems" },
    ],
    fields: [
      title,
      description,
      {
        name: "severity",
        label: "Severity",
        type: "select",
        options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
        default: "HIGH",
      },
      {
        name: "status",
        label: "Incident stage",
        type: "select",
        options: ["INVESTIGATING", "IDENTIFIED", "MONITORING", "RESOLVED"],
        default: "INVESTIGATING",
      },
      {
        name: "ownerId",
        source: "owner_id",
        label: "Incident owner",
        lookup: "staff",
        required: true,
      },
      {
        name: "affectedSystems",
        source: "affected_systems",
        label: "Affected systems",
        required: true,
        max: 500,
      },
      {
        name: "resolution",
        label: "Resolution details",
        type: "multiline",
        max: 10000,
      },
      {
        name: "rootCause",
        source: "root_cause",
        label: "Root cause analysis",
        type: "multiline",
        max: 10000,
      },
      {
        name: "review",
        label: "Post-incident review",
        type: "multiline",
        max: 10000,
      },
    ],
  },
  users: {
    title: "Employees",
    description:
      "Manage account access, team membership, and the people behind every request.",
    singular: "employee",
    writeRoles: admin,
    readRoles: ["ADMIN", "MANAGER", "DEMO"],
    columns: [
      { key: "display_name", title: "Employee" },
      { key: "email", title: "Email" },
      { key: "role", title: "Role", status: true },
      { key: "department_name", title: "Department" },
      { key: "active", title: "Active" },
    ],
    fields: [
      {
        name: "displayName",
        source: "display_name",
        label: "Display name",
        required: true,
        max: 120,
      },
      { name: "email", label: "Email address", required: true, max: 254 },
      {
        name: "role",
        label: "Application role",
        type: "select",
        options: ["EMPLOYEE", "TECHNICIAN", "MANAGER", "ADMIN"],
        default: "EMPLOYEE",
      },
      {
        name: "departmentId",
        source: "department_id",
        label: "Department",
        lookup: "departments",
        required: true,
      },
      {
        name: "active",
        label: "Account active",
        type: "boolean",
        default: "true",
      },
    ],
  },
  departments: {
    title: "Departments",
    description: "Connect business teams with accountable service ownership.",
    singular: "department",
    writeRoles: admin,
    list: true,
    columns: [
      { key: "name", title: "Department" },
      { key: "manager_name", title: "Manager" },
      { key: "support_team", title: "Support team" },
      { key: "employee_count", title: "Employees" },
    ],
    fields: [
      { name: "name", label: "Department name", required: true, max: 100 },
      {
        name: "managerId",
        source: "manager_id",
        label: "Manager",
        lookup: "staff",
      },
      {
        name: "supportTeam",
        source: "support_team",
        label: "Support team",
        required: true,
        default: "Service Desk",
        max: 100,
      },
    ],
  },
  "sla-policies": {
    title: "Service-level policies",
    description: "Set clear response and resolution commitments by priority.",
    singular: "SLA policy",
    writeRoles: ["ADMIN", "MANAGER"],
    list: true,
    idKey: "priority",
    columns: [
      { key: "priority", title: "Priority", status: true },
      { key: "response_minutes", title: "Response minutes" },
      { key: "resolution_minutes", title: "Resolution minutes" },
      { key: "timezone", title: "Time zone" },
      { key: "business_days_only", title: "Business hours only" },
    ],
    fields: [
      {
        name: "responseMinutes",
        source: "response_minutes",
        label: "Response target (minutes)",
        type: "number",
        required: true,
      },
      {
        name: "resolutionMinutes",
        source: "resolution_minutes",
        label: "Resolution target (minutes)",
        type: "number",
        required: true,
      },
      {
        name: "escalationMinutes",
        source: "escalation_minutes",
        label: "Escalate before resolution (minutes)",
        type: "number",
        required: true,
      },
      { name: "timezone", label: "IANA time zone", required: true },
      {
        name: "businessStart",
        source: "business_start",
        label: "Opening hour (0–23)",
        type: "number",
        required: true,
      },
      {
        name: "businessEnd",
        source: "business_end",
        label: "Closing hour (1–24)",
        type: "number",
        required: true,
      },
      {
        name: "businessDaysOnly",
        source: "business_days_only",
        label: "Business days only",
        type: "boolean",
        default: "true",
      },
      {
        name: "holidays",
        label: "Holidays (comma-separated YYYY-MM-DD)",
        type: "holidays",
      },
    ],
  },
  "audit-events": {
    title: "Audit trail",
    description:
      "A durable history of service operations and administrative changes.",
    singular: "audit event",
    writeRoles: [],
    readRoles: ["ADMIN", "MANAGER"],
    columns: [
      { key: "created_at", title: "Time" },
      { key: "actor", title: "Actor" },
      { key: "resource_type", title: "Resource" },
      { key: "action", title: "Action" },
      { key: "detail", title: "Detail" },
    ],
    fields: [],
  },
};
