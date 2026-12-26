/**
 * Zod runtime validation schemas for backend API routes.
 * Bounds payload lengths and enforces clean types while keeping error responses
 * compatible with the existing frontend contract.
 */
import { z } from "zod";
import { MAX_QUESTION_CHARS } from "./requestGuards";

export const ErrorReportSchema = z.object({
  question: z.string().trim().min(1, "question and aiAnswer are required.").max(MAX_QUESTION_CHARS),
  aiAnswer: z.string().trim().min(1, "question and aiAnswer are required.").max(2000),
  expectedAnswer: z.string().trim().max(1000).optional(),
  userExpected: z.string().trim().max(1000).optional(),
  route: z.string().trim().max(120).optional(),
  engine: z.string().trim().max(80).optional(),
  model: z.string().trim().max(120).optional(),
  category: z.string().trim().max(120).optional(),
  parsedQuestion: z.record(z.string(), z.unknown()).optional(),
  latencyMs: z.number().finite().min(0).max(600_000).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const ExpectedAnswerSchema = z.object({
  expectedAnswer: z.string().trim().min(1, "expectedAnswer string is required.").max(1000),
});

export const ErrorRecordIdSchema = z.string().trim().min(1).max(128);

export const FactCandidateIdSchema = z.string().trim().regex(/^fc_[a-z0-9_]{4,64}$/i, "ID kandidat tidak valid.");

export const ApproveFactCandidateSchema = z.object({
  entityName: z.string().trim().min(1).max(160).optional(),
  relation: z.string().trim().min(1).max(64).optional(),
  answer: z.string().trim().min(1).max(240).optional(),
  source: z.string().trim().min(1).max(500).optional(),
});

export const PersistenceSnapshotImportSchema = z.object({
  strategy: z.enum(["merge", "replace"]).optional(),
  schemaVersion: z.number().int().optional(),
  data: z.object({
    approvedFacts: z.array(z.record(z.string(), z.unknown())).max(5000).optional(),
    candidateFacts: z.array(z.record(z.string(), z.unknown())).max(1000).optional(),
    errorQueue: z.array(z.record(z.string(), z.unknown())).max(2000).optional(),
    learnedCache: z.record(z.string(), z.unknown()).optional(),
  }),
});
