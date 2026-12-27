import type { Express } from "express";
import {
  addErrorRecord,
  getErrorRecords,
  removeErrorRecord,
  clearErrorRecords,
  getErrorCount,
  exportErrorReport,
  markExpectedAnswer,
  analyzeErrorsWithGemini,
  diagnoseRealWorldFailure,
  sanitizeDiagnosticText,
} from "../errorFeedback";
import { approveFactCandidate, listFactCandidates, removeFactCandidate } from "../factCurationQueue";
import {
  ApproveFactCandidateSchema,
  ErrorRecordIdSchema,
  ErrorReportSchema,
  ExpectedAnswerSchema,
  FactCandidateIdSchema,
  PersistenceSnapshotImportSchema,
} from "../validationSchemas";
import {
  exportPersistenceSnapshot,
  importPersistenceSnapshot,
} from "../persistenceSnapshot";
import { knowledgeGraphStore } from "../knowledgeGraphStore";
import { forgetReportedAnswer } from "../semanticCache";
import { getGenAI, rejectInvalid } from "../serverHelpers";
import { getErrorMessage, recordHandledCatch } from "../../shared/catchTelemetry";

export function registerErrorAndCurationRoutes(app: Express): void {
// ERROR FEEDBACK & DIAGNOSTIC ENDPOINTS (Patch #12)
// ============================================================================

// 1. Get all error records
app.get("/api/cerdas-cermat/errors", (_req, res) => {
  const records = getErrorRecords();
  return res.json({
    success: true,
    count: records.length,
    data: records,
  });
});

// 2. Report a wrong answer (Add to error queue)
app.post("/api/cerdas-cermat/errors/report", (req, res) => {
  if (!req.body || typeof req.body !== "object") {
    return res.status(400).json({
      success: false,
      error: "Bad Request: Request body must be a valid JSON object.",
    });
  }

  const parsed = ErrorReportSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || "question and aiAnswer are required.";
    return res.status(400).json({
      success: false,
      error: firstIssue,
    });
  }

  const { question, aiAnswer, expectedAnswer, userExpected, route, engine, model, category, parsedQuestion, latencyMs, metadata } = parsed.data;

  try {
    forgetReportedAnswer(question, aiAnswer);
    const metaRoute = typeof metadata?.route === "string" ? metadata.route : undefined;
    const record = addErrorRecord({
      question,
      aiAnswer,
      userExpected: userExpected ?? expectedAnswer,
      expectedAnswer: expectedAnswer ?? userExpected,
      route: route ?? metaRoute ?? engine,
      engine,
      model,
      category,
      parsedQuestion: parsedQuestion as any,
      latencyMs,
      userMarkedWrong: true,
      metadata: metadata as any,
    });

    return res.json({
      success: true,
      data: record,
      count: getErrorCount(),
    });
  } catch (err: unknown) {
    const safeError = sanitizeDiagnosticText(getErrorMessage(err, "Failed to record error."));
    return res.status(500).json({
      success: false,
      error: safeError,
    });
  }
});

// 3. Mark/update expected answer for an error record
app.post("/api/cerdas-cermat/errors/:id/expected", (req, res) => {
  const idParsed = ErrorRecordIdSchema.safeParse(req.params.id);
  const bodyParsed = ExpectedAnswerSchema.safeParse(req.body);

  if (!idParsed.success || !bodyParsed.success) {
    return res.status(400).json({
      success: false,
      error: "expectedAnswer string is required.",
    });
  }

  const updated = markExpectedAnswer(idParsed.data, bodyParsed.data.expectedAnswer);
  if (!updated) {
    return res.status(404).json({
      success: false,
      error: "Error record not found.",
    });
  }

  return res.json({
    success: true,
    message: "Expected answer updated successfully.",
  });
});

// 4. Delete single error record
app.delete("/api/cerdas-cermat/errors/:id", (req, res) => {
  const { id } = req.params;
  const removed = removeErrorRecord(id);
  return res.json({
    success: removed,
    count: getErrorCount(),
  });
});

// 5. Clear all error records
app.delete("/api/cerdas-cermat/errors", (_req, res) => {
  clearErrorRecords();
  return res.json({
    success: true,
    count: 0,
  });
});

// 5b. Pillar 5 — Auto-Curation FactBank Candidate Queue (PIN-protected via app.use("/api/cerdas-cermat"))
app.get("/api/cerdas-cermat/curation/candidates", (_req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  return res.json({
    success: true,
    data: {
      candidates: listFactCandidates(),
      stats: knowledgeGraphStore.getStats(),
    },
  });
});

app.post("/api/cerdas-cermat/curation/candidates/:id/approve", async (req, res) => {
  const idParsed = FactCandidateIdSchema.safeParse(req.params.id);
  const bodyParsed = ApproveFactCandidateSchema.safeParse(req.body || {});
  if (!idParsed.success || !bodyParsed.success) {
    return res.status(400).json({
      success: false,
      error: "Payload persetujuan kandidat tidak valid.",
    });
  }
  try {
    const promoted = await approveFactCandidate(idParsed.data, bodyParsed.data);
    if (!promoted) {
      return res.status(404).json({
        success: false,
        error: "Kandidat tidak ditemukan atau sudah diproses.",
      });
    }
    return res.json({
      success: true,
      data: {
        record: promoted,
        stats: knowledgeGraphStore.getStats(),
      },
    });
  } catch (err: unknown) {
    recordHandledCatch("routes.curation.approve", err);
    return res.status(500).json({
      success: false,
      error: "Gagal menyimpan fakta terkurasi.",
    });
  }
});

app.delete("/api/cerdas-cermat/curation/candidates/:id", (req, res) => {
  const idParsed = FactCandidateIdSchema.safeParse(req.params.id);
  if (!idParsed.success) {
    return res.status(400).json({
      success: false,
      error: "ID kandidat tidak valid.",
    });
  }
  const removed = removeFactCandidate(idParsed.data);
  return res.json({
    success: removed,
    data: { stats: knowledgeGraphStore.getStats() },
  });
});

// 6. Export plain-text standardized report [CCR_ERROR_REPORT_V1] for ChatGPT
app.get("/api/cerdas-cermat/errors/export", (_req, res) => {
  const reportText = exportErrorReport();
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  return res.send(reportText);
});

// 7. AI-Assisted Root Cause Diagnosis via Google AI (gemini-3.8-flash)
app.post("/api/cerdas-cermat/errors/analyze", async (_req, res) => {
  try {
    const analysis = await analyzeErrorsWithGemini(undefined, getGenAI);
    return res.json({
      success: true,
      data: analysis,
    });
  } catch (err: unknown) {
    console.error("[ERROR ANALYZE ENDPOINT] Analysis failed:", err instanceof Error ? err.name : typeof err);
    return res.status(500).json({
      success: false,
      error: sanitizeDiagnosticText(getErrorMessage(err, "Failed to analyze error queue with Google AI.")),
    });
  }
});

// 8. Deterministic Real-World Failure Diagnosis (Checkpoint #35.1 Hardened)
app.post("/api/cerdas-cermat/errors/diagnose", (req, res) => {
  if (!req.body || typeof req.body !== "object") {
    return res.status(400).json({
      success: false,
      error: "Bad Request: Request body must be a valid JSON object.",
    });
  }

  try {
    const diagnosis = diagnoseRealWorldFailure(req.body);
    return res.json({
      success: true,
      data: diagnosis,
    });
  } catch (err: unknown) {
    const safeError = sanitizeDiagnosticText(getErrorMessage(err, "Failed to diagnose real-world failure."));
    return res.status(500).json({
      success: false,
      error: safeError,
    });
  }
});

// 9. Redeploy-safe JSON Backup / Restore for approved_facts, fact_candidates, error_queue & learned_answers
app.get("/api/cerdas-cermat/persistence/snapshot", (_req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  const snapshot = exportPersistenceSnapshot();
  return res.json({ success: true, data: snapshot });
});

app.post("/api/cerdas-cermat/persistence/snapshot", async (req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  const parsed = PersistenceSnapshotImportSchema.safeParse(req.body);
  if (!parsed.success) {
    return rejectInvalid(res, parsed.error.issues[0]?.message || "Format snapshot backup tidak valid.");
  }
  try {
    const strategy = parsed.data.strategy === "replace" ? "replace" : "merge";
    const summary = await importPersistenceSnapshot(
      { data: parsed.data.data as unknown as Parameters<typeof importPersistenceSnapshot>[0]["data"] },
      strategy
    );
    return res.json({ success: true, data: summary });
  } catch (err: unknown) {
    const msg = err instanceof Error ? sanitizeDiagnosticText(err.message) : "Gagal memulihkan snapshot.";
    return res.status(500).json({ success: false, error: msg });
  }
});
}
