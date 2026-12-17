import cors from "cors";
import dotenv from "dotenv";
import express, { Request, Response } from "express";
import helmet from "helmet";

dotenv.config();

export const app = express();
const frontendOrigin = process.env.FRONTEND_ORIGIN ?? "http://localhost:3000";

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: frontendOrigin, methods: ["GET", "POST"], allowedHeaders: ["Authorization", "Content-Type"] }));
app.use(express.json({ limit: "100kb" }));

app.get("/health", (_request: Request, response: Response) => {
  response.json({ status: "alive", service: "DOPPLR reports" });
});

app.get("/exports", (_request: Request, response: Response) => {
  response.status(501).json({
    detail: "Authenticated exports are reserved for Phase 2.",
  });
});

const port = Number(process.env.PORT ?? 4000);
if (require.main === module) {
  app.listen(port, "127.0.0.1", () => {
    console.log(`DOPPLR reports listening on http://127.0.0.1:${port}`);
  });
}
