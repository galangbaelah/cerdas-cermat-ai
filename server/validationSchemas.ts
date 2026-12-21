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
