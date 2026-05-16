import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { systemRouter } from "./_core/systemRouter";
import * as db from "./db";
import { invokeLLM } from "./_core/llm";
import { storagePut } from "./storage";
import { TRPCError } from "@trpc/server";
import { exec } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";
import { validateTemplate, validateDocument, getValidationScoreLabel } from "./validate";

const execAsync = promisify(exec);

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Template Management Module
  templates: router({
    list: publicProcedure
      .input(
        z.object({
          type: z.enum(["letter", "memo", "request", "report", "evaluation", "other"]).optional(),
          isStandard: z.boolean().optional(),
        })
      )
      .query(async ({ input }) => {
        return await db.getTemplates({
          type: input.type as any,
          isStandard: input.isStandard,
        });
      }),

    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const template = await db.getTemplateById(input.id);
        if (!template) throw new TRPCError({ code: "NOT_FOUND" });
        return template;
      }),

    create: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1),
          description: z.string().optional(),
          type: z.enum(["letter", "memo", "request", "report", "evaluation", "other"]),
          content: z.string().min(1),
          placeholders: z.array(z.any()).optional(),
          compliance: z.any().optional(),
          isStandard: z.boolean().default(false),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const result = await db.createTemplate({
          name: input.name,
          description: input.description,
          type: input.type,
          content: input.content,
          placeholders: input.placeholders,
          compliance: input.compliance,
          isStandard: input.isStandard,
          createdBy: ctx.user.id,
        });

        await db.logActivity({
          userId: ctx.user.id,
          action: "create_template",
          entityType: "template",
          entityId: (result as any).insertId,
        });

        return { id: (result as any).insertId };
      }),

    analyzePlaceholders: protectedProcedure
      .input(z.object({ content: z.string() }))
      .mutation(async ({ input }) => {
        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content:
                "You are a document analysis expert. Analyze the template content and extract all placeholders that need to be filled. Return a JSON array of objects with 'name' and 'description' fields.",
            },
            {
              role: "user",
              content: `Analyze this template and extract placeholders:\n\n${input.content}`,
            },
          ] as any,
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "placeholders",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  placeholders: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string" },
                        description: { type: "string" },
                      },
                      required: ["name", "description"],
                    },
                  },
                },
                required: ["placeholders"],
                additionalProperties: false,
              },
            },
          } as any,
        });

        const content = response.choices[0]?.message.content;
        if (!content) return { placeholders: [] };

        try {
          const parsed = JSON.parse(typeof content === "string" ? content : JSON.stringify(content));
          return parsed;
        } catch {
          return { placeholders: [] };
        }
      }),
  }),

  // Document Management Module
  documents: router({
    list: protectedProcedure
      .input(
        z.object({
          status: z.string().optional(),
          departmentId: z.number().optional(),
          limit: z.number().default(20),
          offset: z.number().default(0),
        })
      )
      .query(async ({ input, ctx }) => {
        return await db.getDocuments({
          createdBy: ctx.user.id,
          status: input.status as any,
          departmentId: input.departmentId,
          limit: input.limit,
          offset: input.offset,
        });
      }),

    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input, ctx }) => {
        const doc = await db.getDocumentById(input.id);
        if (!doc || doc.createdBy !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN" });
        }
        return doc;
      }),

    create: protectedProcedure
      .input(
        z.object({
          title: z.string().min(1),
          type: z.enum(["letter", "memo", "request", "report", "evaluation", "other"]),
          templateId: z.number().optional(),
          subject: z.string().optional(),
          content: z.string().optional(),
          departmentId: z.number().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const result = await db.createDocument({
          title: input.title,
          type: input.type,
          templateId: input.templateId,
          subject: input.subject,
          content: input.content,
          departmentId: input.departmentId,
          createdBy: ctx.user.id,
          status: "draft",
        });

        await db.logActivity({
          userId: ctx.user.id,
          action: "create_document",
          entityType: "document",
          entityId: (result as any).insertId,
        });

        return { id: (result as any).insertId };
      }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          title: z.string().optional(),
          content: z.string().optional(),
          subject: z.string().optional(),
          metadata: z.any().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const doc = await db.getDocumentById(input.id);
        if (!doc || doc.createdBy !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN" });
        }

        await db.updateDocument(input.id, {
          title: input.title,
          content: input.content,
          subject: input.subject,
          metadata: input.metadata,
        });

        await db.logActivity({
          userId: ctx.user.id,
          action: "update_document",
          entityType: "document",
          entityId: input.id,
        });

        return { success: true };
      }),

    publish: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const doc = await db.getDocumentById(input.id);
        if (!doc || doc.createdBy !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN" });
        }

        await db.updateDocument(input.id, {
          status: "published",
          publishedAt: new Date(),
        });

        await db.logActivity({
          userId: ctx.user.id,
          action: "publish_document",
          entityType: "document",
          entityId: input.id,
        });

        return { success: true };
      }),
  }),

  // Workflow Management Module
  workflows: router({
    list: publicProcedure
      .input(
        z.object({
          documentType: z.string().optional(),
        })
      )
      .query(async ({ input }) => {
        return await db.getWorkflows({
          documentType: input.documentType as any,
        });
      }),

    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const workflow = await db.getWorkflowById(input.id);
        if (!workflow) throw new TRPCError({ code: "NOT_FOUND" });
        return workflow;
      }),

    create: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1),
          description: z.string().optional(),
          documentType: z.enum(["letter", "memo", "request", "report", "evaluation", "other"]),
          steps: z.array(z.any()),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN" });
        }

        const result = await db.createWorkflow({
          name: input.name,
          description: input.description,
          documentType: input.documentType,
          steps: input.steps,
          createdBy: ctx.user.id,
        });

        return { id: (result as any).insertId };
      }),
  }),

  // Approval Management Module
  approvals: router({
    list: protectedProcedure
      .input(
        z.object({
          status: z.string().optional(),
        })
      )
           .query(async ({ input, ctx }) => {
        return await db.getApprovals({
          assignedTo: ctx.user.id,
          status: input.status as any,
        });
      }),

    approve: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          comment: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const approvals = await db.getApprovals({ assignedTo: ctx.user.id });
        const approval = approvals.find((a: any) => a.id === input.id);
        if (!approval || approval.assignedTo !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN" });
        }

        await db.updateApproval(input.id, {
          status: "approved",
          approvedBy: ctx.user.id,
          approvedAt: new Date(),
          comment: input.comment,
        });

        const doc = await db.getDocumentById((approval as any).documentId);
        if (doc) {
          await db.createNotification({
            userId: doc.createdBy,
            type: "document_approved",
            title: "เอกสารได้รับการอนุมัติ",
            message: `เอกสาร "${doc.title}" ได้รับการอนุมัติแล้ว`,
            relatedDocumentId: doc.id,
            relatedApprovalId: input.id,
          });
        }

        return { success: true };
      }),

    reject: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          comment: z.string(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const approvals = await db.getApprovals({ assignedTo: ctx.user.id });
        const approval = approvals.find((a: any) => a.id === input.id);
        if (!approval || approval.assignedTo !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN" });
        }

        await db.updateApproval(input.id, {
          status: "rejected",
          approvedBy: ctx.user.id,
          approvedAt: new Date(),
          comment: input.comment,
        });

        const doc = await db.getDocumentById((approval as any).documentId);
        if (doc) {
          await db.createNotification({
            userId: doc.createdBy,
            type: "document_rejected",
            title: "เอกสารถูกปฏิเสธ",
            message: `เอกสาร "${doc.title}" ถูกปฏิเสธ: ${input.comment}`,
            relatedDocumentId: doc.id,
            relatedApprovalId: input.id,
          });
        }

        return { success: true };
      }),
  }),

  // Notification Management Module
  notifications: router({
    list: protectedProcedure
      .input(
        z.object({
          isRead: z.boolean().optional(),
          limit: z.number().default(20),
        })
      )
      .query(async ({ input, ctx }) => {
        return await db.getNotifications(ctx.user.id, {
          isRead: input.isRead,
          limit: input.limit,
        });
      }),

    markAsRead: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        await db.markNotificationAsRead(input.id);
        return { success: true };
      }),

    getPreferences: protectedProcedure.query(async ({ ctx }) => {
      const prefs = await db.getNotificationPreferences(ctx.user.id);
      return prefs;
    }),

    updatePreferences: protectedProcedure
      .input(z.any())
      .mutation(async ({ input, ctx }) => {
        await db.createOrUpdateNotificationPreferences({
          userId: ctx.user.id,
          ...(input as any),
        });
        return { success: true };
      }),
  }),

  // User Management Module
  users: router({
    list: protectedProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN" });
        }
        return [] as any[]; // TODO: implement user listing
    }),

    updateRole: protectedProcedure
      .input(
        z.object({
          userId: z.number(),
          role: z.enum(["user", "admin", "officer", "approver"]),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN" });
        }

        await db.logActivity({
          userId: ctx.user.id,
          action: "update_user_role",
          entityType: "user",
          entityId: input.userId,
          details: { newRole: input.role } as any,
        });

        return { success: true };
      }),
  }),

  // Dashboard Module
  dashboard: router({
    stats: protectedProcedure.query(async ({ ctx }) => {
      const documents = await db.getDocuments({ createdBy: ctx.user.id, limit: 1000 });
      const approvals = await db.getApprovals({ assignedTo: ctx.user.id });
      const notifications = await db.getNotifications(ctx.user.id, { isRead: false });

      return {
        totalDocuments: documents.length,
        pendingApprovals: approvals.filter((a: any) => a.status === "pending").length,
        unreadNotifications: notifications.length,
        recentDocuments: documents.slice(0, 5),
      };
    }),

    recentActivity: protectedProcedure
      .input(z.object({ limit: z.number().default(10) }))
      .query(async ({ input, ctx }) => {
        return await db.getActivityLogs({
          userId: ctx.user.id,
          limit: input.limit,
        });
      }),
  }),

  // Validation Module
  validation: router({
    validateTemplate: protectedProcedure
      .input(
        z.object({
          content: z.string(),
          name: z.string(),
        })
      )
      .mutation(async ({ input }) => {
        const result = validateTemplate(input.content, input.name);
        return {
          ...result,
          scoreLabel: getValidationScoreLabel(result.score),
        };
      }),

    validateDocument: protectedProcedure
      .input(
        z.object({
          content: z.string(),
          documentType: z.string(),
        })
      )
      .mutation(async ({ input }) => {
        const result = validateDocument(input.content, input.documentType);
        return {
          ...result,
          scoreLabel: getValidationScoreLabel(result.score),
        };
      }),
  }),

  // AI Extraction Module
  extraction: router({
    extractTextFromFile: protectedProcedure
      .input(z.object({ storageKey: z.string() }))
      .mutation(async ({ input }) => {
        try {
          const signedUrl = await db.getSignedUrl(input.storageKey);
          const tempDir = path.join(process.cwd(), "temp");
          if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir);
          
          const fileName = input.storageKey.split("/").pop() || "tempfile";
          const filePath = path.join(tempDir, fileName);
          
          // Download file
          const response = await fetch(signedUrl);
          const buffer = await response.arrayBuffer();
          fs.writeFileSync(filePath, Buffer.from(buffer));
          
          const { stdout } = await execAsync(`python3 server/extract_text.py "${filePath}"`);
          
          // Cleanup
          fs.unlinkSync(filePath);
          
          return JSON.parse(stdout);
        } catch (error) {
          console.error("Extraction error:", error);
          return { error: "Failed to extract text from file" };
        }
      }),

    analyzeDocument: protectedProcedure
      .input(
        z.object({
          content: z.string(),
          fileType: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content:
                "You are a Thai government document analysis expert. Extract key information from the document including: project/activity name, departments involved, dates, recipients, senders, and key points. Return as JSON.",
            },
            {
              role: "user",
              content: `Analyze this document:\n\n${input.content}`,
            },
          ] as any,
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "document_analysis",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  projects: { type: "array", items: { type: "string" } },
                  departments: { type: "array", items: { type: "string" } },
                  dates: { type: "array", items: { type: "string" } },
                  recipients: { type: "array", items: { type: "string" } },
                  senders: { type: "array", items: { type: "string" } },
                  summary: { type: "string" },
                },
                required: ["projects", "departments", "dates", "recipients", "senders", "summary"],
                additionalProperties: false,
              },
            },
          } as any,
        });

        const content = response.choices[0]?.message.content;
        if (!content) return { error: "Failed to analyze document" };

        try {
          return JSON.parse(typeof content === "string" ? content : JSON.stringify(content));
        } catch {
          return { error: "Failed to parse analysis" };
        }
      }),
  }),
});

export type AppRouter = typeof appRouter;
