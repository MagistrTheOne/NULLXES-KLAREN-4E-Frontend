import { z } from "zod";
import type { WorkspaceData } from "@/types/workspace";
import { chatPhase1Tools, chatToolSummarySchema } from "@/lib/chat/message-parts";

const preferencesSchema = z.object({
  sidebarCollapsed: z.boolean(),
  portraitVisible: z.boolean(),
  reducedMotion: z.boolean(),
  enterToSend: z.boolean(),
  userName: z.string().max(60),
  userContext: z.string().max(500),
  pinnedMemories: z.array(z.object({ id: z.string().min(1).max(100), text: z.string().min(1).max(240) })).max(10).default([]),
  projectContexts: z.record(z.string().max(100), z.string().max(1200)).default({}),
  projectFiles: z.record(z.string().max(100), z.array(z.object({ id: z.string().min(1).max(100), name: z.string().min(1).max(255), mediaType: z.string().max(120), contentText: z.string().max(3000).optional(), remoteFileId: z.string().max(160).optional(), remoteFileProof: z.string().max(160).optional() })).max(5)).default({}),
  sharpness: z.enum(["balanced", "wry", "sharp"]),
  roleplayEnabled: z.boolean(),
  adultThemesEnabled: z.boolean(),
  codingModeEnabled: z.boolean(),
  codingStyle: z.enum(["balanced", "concise", "step-by-step"]),
  renderMarkdown: z.boolean(),
});

const attachmentSchema = z.object({
  id: z.string().min(1).max(100),
  name: z.string().min(1).max(255),
  mediaType: z.string().min(1).max(120),
  previewDataUrl: z.string().max(4_000_000).optional(),
  contentText: z.string().max(3_000).optional(),
  remoteFileId: z.string().max(160).optional(),
  remoteFileProof: z.string().max(160).optional(),
});

const messagePartSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("text"),
    text: z.string(),
  }),
  z.object({
    type: z.literal("tool"),
    tool: z.enum(chatPhase1Tools),
    requestId: z.string().max(80),
    status: z.enum(["pending", "ok", "error"]),
    summary: chatToolSummarySchema.optional(),
    errorMessage: z.string().max(500).optional(),
  }),
]);

const messageSchema = z.object({
  id: z.string().min(1).max(100),
  role: z.enum(["user", "assistant"]),
  // Stored transcripts are bounded by the workspace body limit; model input is bounded separately.
  content: z.string(),
  createdAt: z.string().datetime(),
  attachments: z.array(attachmentSchema).max(10),
  parts: z.array(messagePartSchema).max(12).optional(),
});

export const conversationSchema = z.object({
  id: z.string().min(1).max(100),
  title: z.string().min(1).max(160),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  projectId: z.string().max(100).nullable(),
  messages: z.array(messageSchema).max(2_000),
});

const projectSchema = z.object({
  id: z.string().min(1).max(100),
  name: z.string().min(1).max(120),
  createdAt: z.string().datetime(),
});

export const workspaceDataSchema = z
  .object({
    conversations: z.array(conversationSchema).max(500),
    projects: z.array(projectSchema).max(100),
    preferences: preferencesSchema,
  })
  .superRefine((data, context) => {
    const projectIds = new Set(data.projects.map((project) => project.id));
    if (projectIds.size !== data.projects.length) {
      context.addIssue({
        code: "custom",
        message: "Duplicate project id.",
        path: ["projects"],
      });
    }

    const conversationIds = new Set<string>();
    const messageIds = new Set<string>();
    let messageCount = 0;
    let totalTextLength = 0;

    for (const conversation of data.conversations) {
      if (conversationIds.has(conversation.id)) {
        context.addIssue({
          code: "custom",
          message: "Duplicate conversation id.",
          path: ["conversations"],
        });
      }
      conversationIds.add(conversation.id);

      if (conversation.projectId && !projectIds.has(conversation.projectId)) {
        context.addIssue({
          code: "custom",
          message: "Conversation project does not belong to this workspace.",
          path: ["conversations"],
        });
      }

      messageCount += conversation.messages.length;
      totalTextLength += conversation.messages.reduce(
        (total, message) => total + message.content.length,
        0,
      );
      for (const message of conversation.messages) {
        if (messageIds.has(message.id)) {
          context.addIssue({
            code: "custom",
            message: "Duplicate message id.",
            path: ["conversations"],
          });
        }
        messageIds.add(message.id);
      }
    }

    if (messageCount > 10_000 || totalTextLength > 10_000_000) {
      context.addIssue({
        code: "custom",
        message: "Workspace data exceeds supported limits.",
        path: ["conversations"],
      });
    }
  });

export type ParsedWorkspaceData = z.infer<typeof workspaceDataSchema>;

export function toWorkspaceData(data: ParsedWorkspaceData): WorkspaceData {
  return data;
}
