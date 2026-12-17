import cors from "cors";
import dotenv from "dotenv";
import express, { Request, Response } from "express";
import helmet from "helmet";

dotenv.config();

export const app = express();
const frontendOrigin = process.env.FRONTEND_ORIGIN ?? "http://localhost:3000";
const fastApiUrl = () => process.env.FASTAPI_URL ?? "http://127.0.0.1:8000";
const exportTimeoutMs = Number(process.env.EXPORT_TIMEOUT_MS ?? 5000);

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin: frontendOrigin,
  methods: ["GET"],
  allowedHeaders: ["Authorization", "Accept"],
}));

function escapeCsv(value: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

app.get("/health", (_request: Request, response: Response) => {
  response.json({ status: "alive", service: "DOPPLR reports" });
});

app.get("/exports", async (request: Request, response: Response) => {
  const authorization = request.header("authorization");
  if (!authorization?.toLowerCase().startsWith("bearer ")) {
    response.status(401).json({ detail: "A bearer token is required." });
    return;
  }

  const page = 1;
  const pageSize = 100;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), exportTimeoutMs);

  try {
    const upstream = await fetch(
      `${fastApiUrl()}/history?page=${page}&page_size=${pageSize}`,
      {
        headers: {
          Authorization: authorization,
          Accept: "application/json",
        },
        signal: controller.signal,
      },
    );
    if (upstream.status === 401) {
      response.status(401).json({ detail: "The authentication credential is invalid or expired." });
      return;
    }
    if (upstream.status === 403) {
      response.status(403).json({ detail: "The requested export is not permitted." });
      return;
    }
    if (!upstream.ok) {
      response.status(upstream.status >= 500 ? 503 : upstream.status)
        .json({ detail: "History export is temporarily unavailable." });
      return;
    }

    const history = await upstream.json() as {
      items?: Array<Record<string, unknown>>;
    };
    const items = history.items ?? [];
    const header = ["id", "class_id", "confidence", "model_version", "created_at"];
    const rows = items.map((item) => [
      item.id,
      item.class_id,
      item.confidence,
      item.model_version,
      item.created_at,
    ].map(escapeCsv).join(","));
    const csv = [header.map(escapeCsv).join(","), ...rows].join("\r\n") + "\r\n";

    response.setHeader("Content-Type", "text/csv; charset=utf-8");
    response.setHeader("Content-Disposition", 'attachment; filename="dopplr-history.csv"');
    response.status(200).send(csv);
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      response.status(504).json({ detail: "The history service timed out." });
      return;
    }
    response.status(503).json({ detail: "The history service is unavailable." });
  } finally {
    clearTimeout(timeout);
  }
});

const port = Number(process.env.PORT ?? 4000);
if (require.main === module) {
  app.listen(port, "127.0.0.1", () => {
    console.log(`DOPPLR reports listening on http://127.0.0.1:${port}`);
  });
}
