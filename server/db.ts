import { eq, desc, and, like, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  documents,
  templates,
  workflows,
  approvals,
  notifications,
  departments,
  projects,
  activityLogs,
  documentTags,
  notificationPreferences,
  workflowInstances,
} from "../drizzle/schema";
import { ENV } from "./_core/env";
import { storageGetSignedUrl } from "./storage";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod", "position", "phone"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (user.departmentId !== undefined) {
      values.departmentId = user.departmentId;
      updateSet.departmentId = user.departmentId;
    }

    if (user.isActive !== undefined) {
      values.isActive = user.isActive;
      updateSet.isActive = user.isActive;
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getDocuments(filters?: {
  createdBy?: number;
  status?: string;
  departmentId?: number;
  limit?: number;
  offset?: number;
}) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [];
  if (filters?.createdBy) {
    conditions.push(eq(documents.createdBy, filters.createdBy));
  }
  if (filters?.status) {
    conditions.push(eq(documents.status, filters.status as any));
  }
  if (filters?.departmentId) {
    conditions.push(eq(documents.departmentId, filters.departmentId));
  }

  let query: any = conditions.length > 0
    ? db.select().from(documents).where(and(...conditions))
    : db.select().from(documents);
  
  query = query.orderBy(desc(documents.createdAt));

  if (filters?.limit) {
    query = query.limit(filters.limit);
  }
  if (filters?.offset) {
    query = query.offset(filters.offset);
  }

  return await query;
}

export async function getDocumentById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(documents).where(eq(documents.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createDocument(data: typeof documents.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(documents).values(data);
  return result;
}

export async function updateDocument(id: number, data: Partial<typeof documents.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(documents).set(data).where(eq(documents.id, id));
}

export async function getTemplates(filters?: { type?: string; isStandard?: boolean }) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [];
  if (filters?.type) {
    conditions.push(eq(templates.type, filters.type as any));
  }
  if (filters?.isStandard !== undefined) {
    conditions.push(eq(templates.isStandard, filters.isStandard));
  }

  let query: any = conditions.length > 0
    ? db.select().from(templates).where(and(...conditions))
    : db.select().from(templates);
  
  return await query.orderBy(desc(templates.createdAt));
}

export async function getTemplateById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(templates).where(eq(templates.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createTemplate(data: typeof templates.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(templates).values(data);
  return result;
}

export async function getApprovals(filters?: {
  assignedTo?: number;
  status?: string;
  documentId?: number;
}) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [];
  if (filters?.assignedTo) {
    conditions.push(eq(approvals.assignedTo, filters.assignedTo));
  }
  if (filters?.status) {
    conditions.push(eq(approvals.status, filters.status as any));
  }
  if (filters?.documentId) {
    conditions.push(eq(approvals.documentId, filters.documentId));
  }

  let query: any = conditions.length > 0
    ? db.select().from(approvals).where(and(...conditions))
    : db.select().from(approvals);
  
  return await query.orderBy(desc(approvals.createdAt));
}

export async function createApproval(data: typeof approvals.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(approvals).values(data);
  return result;
}

export async function updateApproval(id: number, data: Partial<typeof approvals.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(approvals).set(data).where(eq(approvals.id, id));
}

export async function getNotifications(userId: number, filters?: { isRead?: boolean; limit?: number }) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [eq(notifications.userId, userId)];
  if (filters?.isRead !== undefined) {
    conditions.push(eq(notifications.isRead, filters.isRead));
  }

  let query: any = db.select().from(notifications).where(and(...conditions));
  query = query.orderBy(desc(notifications.createdAt));

  if (filters?.limit) {
    query = query.limit(filters.limit);
  }

  return await query;
}

export async function createNotification(data: typeof notifications.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(notifications).values(data);
  return result;
}

export async function markNotificationAsRead(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(notifications).set({ isRead: true, readAt: new Date() }).where(eq(notifications.id, id));
}

export async function getDepartments() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(departments).orderBy(departments.name);
}

export async function getDepartmentById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(departments).where(eq(departments.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createDepartment(data: typeof departments.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(departments).values(data);
  return result;
}

export async function getProjects(filters?: { departmentId?: number; status?: string }) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [];
  if (filters?.departmentId) {
    conditions.push(eq(projects.departmentId, filters.departmentId));
  }
  if (filters?.status) {
    conditions.push(eq(projects.status, filters.status as any));
  }

  if (conditions.length > 0) {
    return await db.select().from(projects).where(and(...conditions)).orderBy(desc(projects.createdAt));
  }
  return await db.select().from(projects).orderBy(desc(projects.createdAt));
}

export async function getProjectById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createProject(data: typeof projects.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(projects).values(data);
  return result;
}

export async function logActivity(data: typeof activityLogs.$inferInsert) {
  const db = await getDb();
  if (!db) return;

  await db.insert(activityLogs).values(data);
}

export async function getSignedUrl(key: string) {
  return await storageGetSignedUrl(key);
}

export async function getActivityLogs(filters?: { userId?: number; limit?: number }) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [];
  if (filters?.userId) {
    conditions.push(eq(activityLogs.userId, filters.userId));
  }

  let query: any = conditions.length > 0 
    ? db.select().from(activityLogs).where(and(...conditions))
    : db.select().from(activityLogs);
  
  query = query.orderBy(desc(activityLogs.createdAt));

  if (filters?.limit) {
    query = query.limit(filters.limit);
  }

  return await query;
}

export async function getWorkflows(filters?: { documentType?: string }) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [eq(workflows.isActive, true)];
  if (filters?.documentType) {
    conditions.push(eq(workflows.documentType, filters.documentType as any));
  }

  return await db.select().from(workflows).where(and(...conditions));
}

export async function getWorkflowById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(workflows).where(eq(workflows.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createWorkflow(data: typeof workflows.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(workflows).values(data);
  return result;
}

export async function getWorkflowInstance(documentId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(workflowInstances)
    .where(eq(workflowInstances.documentId, documentId))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createWorkflowInstance(data: typeof workflowInstances.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(workflowInstances).values(data);
  return result;
}

export async function updateWorkflowInstance(
  id: number,
  data: Partial<typeof workflowInstances.$inferInsert>
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(workflowInstances).set(data).where(eq(workflowInstances.id, id));
}

export async function getNotificationPreferences(userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(notificationPreferences)
    .where(eq(notificationPreferences.userId, userId))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createOrUpdateNotificationPreferences(
  data: typeof notificationPreferences.$inferInsert
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .insert(notificationPreferences)
    .values(data)
    .onDuplicateKeyUpdate({ set: data });
}
