import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  boolean,
  json,
  decimal,
  index,
  foreignKey,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin", "officer", "approver"]).default("user").notNull(),
  departmentId: int("departmentId"),
  position: varchar("position", { length: 255 }),
  phone: varchar("phone", { length: 20 }),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Department/Organization table
 */
export const departments = mysqlTable("departments", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  code: varchar("code", { length: 50 }).notNull().unique(),
  description: text("description"),
  parentDepartmentId: int("parentDepartmentId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Department = typeof departments.$inferSelect;
export type InsertDepartment = typeof departments.$inferInsert;

/**
 * Document Templates table
 */
export const templates = mysqlTable("templates", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  type: mysqlEnum("type", [
    "letter",
    "memo",
    "request",
    "report",
    "evaluation",
    "other",
  ]).notNull(),
  content: text("content").notNull(), // HTML or template markup
  placeholders: json("placeholders"), // JSON array of placeholder definitions
  compliance: json("compliance"), // Compliance rules (font, margins, etc.)
  isStandard: boolean("isStandard").default(false).notNull(),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Template = typeof templates.$inferSelect;
export type InsertTemplate = typeof templates.$inferInsert;

/**
 * Documents table
 */
export const documents = mysqlTable(
  "documents",
  {
    id: int("id").autoincrement().primaryKey(),
    title: varchar("title", { length: 255 }).notNull(),
    documentNumber: varchar("documentNumber", { length: 50 }),
    type: mysqlEnum("type", [
      "letter",
      "memo",
      "request",
      "report",
      "evaluation",
      "other",
    ]).notNull(),
    status: mysqlEnum("status", [
      "draft",
      "pending_approval",
      "approved",
      "rejected",
      "published",
      "archived",
    ])
      .default("draft")
      .notNull(),
    templateId: int("templateId"),
    createdBy: int("createdBy").notNull(),
    departmentId: int("departmentId"),
    recipientId: int("recipientId"),
    senderId: int("senderId"),
    subject: text("subject"),
    summary: text("summary"),
    content: text("content"), // Final document content
    metadata: json("metadata"), // Extracted metadata (dates, recipients, etc.)
    storageKey: varchar("storageKey", { length: 500 }), // S3 storage key
    storageUrl: varchar("storageUrl", { length: 500 }), // S3 storage URL
    fileType: varchar("fileType", { length: 20 }), // pdf, docx, etc.
    projectId: int("projectId"),
    tags: json("tags"), // JSON array of tags
    isConfidential: boolean("isConfidential").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
    publishedAt: timestamp("publishedAt"),
  },
  (table) => [
    index("idx_createdBy").on(table.createdBy),
    index("idx_status").on(table.status),
    index("idx_departmentId").on(table.departmentId),
    index("idx_projectId").on(table.projectId),
  ]
);

export type Document = typeof documents.$inferSelect;
export type InsertDocument = typeof documents.$inferInsert;

/**
 * Document Versions table
 */
export const documentVersions = mysqlTable("documentVersions", {
  id: int("id").autoincrement().primaryKey(),
  documentId: int("documentId").notNull(),
  versionNumber: int("versionNumber").notNull(),
  content: text("content").notNull(),
  storageKey: varchar("storageKey", { length: 500 }),
  storageUrl: varchar("storageUrl", { length: 500 }),
  createdBy: int("createdBy").notNull(),
  changeNote: text("changeNote"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type DocumentVersion = typeof documentVersions.$inferSelect;
export type InsertDocumentVersion = typeof documentVersions.$inferInsert;

/**
 * Workflows table
 */
export const workflows = mysqlTable("workflows", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  documentType: mysqlEnum("documentType", [
    "letter",
    "memo",
    "request",
    "report",
    "evaluation",
    "other",
  ]).notNull(),
  steps: json("steps").notNull(), // JSON array of workflow steps
  isActive: boolean("isActive").default(true).notNull(),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Workflow = typeof workflows.$inferSelect;
export type InsertWorkflow = typeof workflows.$inferInsert;

/**
 * Workflow Instances table
 */
export const workflowInstances = mysqlTable(
  "workflowInstances",
  {
    id: int("id").autoincrement().primaryKey(),
    workflowId: int("workflowId").notNull(),
    documentId: int("documentId").notNull(),
    currentStep: int("currentStep").notNull(),
    status: mysqlEnum("status", [
      "in_progress",
      "completed",
      "rejected",
      "cancelled",
    ])
      .default("in_progress")
      .notNull(),
    data: json("data"), // Workflow state data
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
    completedAt: timestamp("completedAt"),
  },
  (table) => [index("idx_documentId").on(table.documentId)]
);

export type WorkflowInstance = typeof workflowInstances.$inferSelect;
export type InsertWorkflowInstance = typeof workflowInstances.$inferInsert;

/**
 * Approvals table
 */
export const approvals = mysqlTable(
  "approvals",
  {
    id: int("id").autoincrement().primaryKey(),
    workflowInstanceId: int("workflowInstanceId").notNull(),
    documentId: int("documentId").notNull(),
    stepNumber: int("stepNumber").notNull(),
    assignedTo: int("assignedTo").notNull(),
    status: mysqlEnum("status", [
      "pending",
      "approved",
      "rejected",
      "reassigned",
    ])
      .default("pending")
      .notNull(),
    comment: text("comment"),
    approvedBy: int("approvedBy"),
    approvedAt: timestamp("approvedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    index("idx_assignedTo").on(table.assignedTo),
    index("idx_documentId").on(table.documentId),
  ]
);

export type Approval = typeof approvals.$inferSelect;
export type InsertApproval = typeof approvals.$inferInsert;

/**
 * Notifications table
 */
export const notifications = mysqlTable(
  "notifications",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    type: mysqlEnum("type", [
      "document_created",
      "approval_requested",
      "document_approved",
      "document_rejected",
      "document_published",
      "task_assigned",
      "system_alert",
    ]).notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    message: text("message"),
    relatedDocumentId: int("relatedDocumentId"),
    relatedApprovalId: int("relatedApprovalId"),
    isRead: boolean("isRead").default(false).notNull(),
    readAt: timestamp("readAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => [
    index("idx_userId").on(table.userId),
    index("idx_isRead").on(table.isRead),
  ]
);

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

/**
 * Notification Preferences table
 */
export const notificationPreferences = mysqlTable("notificationPreferences", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  emailNotifications: boolean("emailNotifications").default(true).notNull(),
  inAppNotifications: boolean("inAppNotifications").default(true).notNull(),
  documentCreatedAlert: boolean("documentCreatedAlert").default(true).notNull(),
  approvalRequestedAlert: boolean("approvalRequestedAlert").default(true).notNull(),
  documentApprovedAlert: boolean("documentApprovedAlert").default(true).notNull(),
  documentRejectedAlert: boolean("documentRejectedAlert").default(true).notNull(),
  taskAssignedAlert: boolean("taskAssignedAlert").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type NotificationPreference = typeof notificationPreferences.$inferSelect;
export type InsertNotificationPreference = typeof notificationPreferences.$inferInsert;

/**
 * Projects table
 */
export const projects = mysqlTable("projects", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  code: varchar("code", { length: 50 }).notNull().unique(),
  description: text("description"),
  departmentId: int("departmentId"),
  startDate: timestamp("startDate"),
  endDate: timestamp("endDate"),
  status: mysqlEnum("status", [
    "planning",
    "active",
    "completed",
    "archived",
  ])
    .default("active")
    .notNull(),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Project = typeof projects.$inferSelect;
export type InsertProject = typeof projects.$inferInsert;

/**
 * Activity Log table
 */
export const activityLogs = mysqlTable(
  "activityLogs",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    action: varchar("action", { length: 100 }).notNull(),
    entityType: varchar("entityType", { length: 50 }).notNull(),
    entityId: int("entityId"),
    details: json("details"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => [
    index("idx_userId").on(table.userId),
    index("idx_createdAt").on(table.createdAt),
  ]
);

export type ActivityLog = typeof activityLogs.$inferSelect;
export type InsertActivityLog = typeof activityLogs.$inferInsert;

/**
 * Document Tags table
 */
export const documentTags = mysqlTable("documentTags", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  description: text("description"),
  color: varchar("color", { length: 20 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type DocumentTag = typeof documentTags.$inferSelect;
export type InsertDocumentTag = typeof documentTags.$inferInsert;

/**
 * Document Tag Assignments table
 */
export const documentTagAssignments = mysqlTable("documentTagAssignments", {
  id: int("id").autoincrement().primaryKey(),
  documentId: int("documentId").notNull(),
  tagId: int("tagId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type DocumentTagAssignment = typeof documentTagAssignments.$inferSelect;
export type InsertDocumentTagAssignment = typeof documentTagAssignments.$inferInsert;

/**
 * Compliance Rules table
 */
export const complianceRules = mysqlTable("complianceRules", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  rules: json("rules").notNull(), // JSON object with compliance rules
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ComplianceRule = typeof complianceRules.$inferSelect;
export type InsertComplianceRule = typeof complianceRules.$inferInsert;
