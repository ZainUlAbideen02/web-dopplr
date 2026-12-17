import assert from "node:assert/strict";
import http from "node:http";
import test from "node:test";

async function withApp(run: (baseUrl: string) => Promise<void>) {
  const { app } = await import("../src/index");
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  assert(address && typeof address === "object");
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => error ? reject(error) : resolve()));
  }
}

test("reports health endpoint", async () => {
  await withApp(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/health`);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).status, "alive");
  });
});

test("exports require bearer credentials", async () => {
  await withApp(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/exports`);
    assert.equal(response.status, 401);
  });
});

test("exports forward bearer credentials and escape CSV injection", async () => {
  const upstream = http.createServer((request, response) => {
    assert.equal(request.headers.authorization, "Bearer test-token");
    assert.equal(request.url, "/history?page=1&page_size=100");
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({
      items: [{
        id: "one",
        class_id: "=HYPERLINK(\"https://example.com\")",
        confidence: 0.75,
        model_version: "@draft",
        created_at: "2026-12-17T00:00:00Z",
      }],
    }));
  });
  await new Promise<void>((resolve) => upstream.listen(0, "127.0.0.1", resolve));
  const address = upstream.address();
  assert(address && typeof address === "object");
  process.env.FASTAPI_URL = `http://127.0.0.1:${address.port}`;

  await withApp(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/exports`, {
      headers: { Authorization: "Bearer test-token" },
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "text/csv; charset=utf-8");
    const csv = await response.text();
    assert.match(csv, /'=HYPERLINK/);
    assert.match(csv, /'@draft/);
  });

  await new Promise<void>((resolve, reject) =>
    upstream.close((error) => error ? reject(error) : resolve()));
});

test("exports paginate beyond 100 history rows", async () => {
  const upstream = http.createServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://localhost");
    const page = Number(url.searchParams.get("page") ?? "1");
    const start = (page - 1) * 100;
    const items = Array.from({ length: page === 1 ? 100 : 1 }, (_, index) => ({
      id: `row-${start + index}`,
      class_id: 0,
      confidence: 0.75,
      model_version: "custom-cnn",
      created_at: "2026-12-17T00:00:00Z",
    }));
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ items, total: 101 }));
  });
  await new Promise<void>((resolve) => upstream.listen(0, "127.0.0.1", resolve));
  const address = upstream.address();
  assert(address && typeof address === "object");
  process.env.FASTAPI_URL = `http://127.0.0.1:${address.port}`;

  await withApp(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/exports`, {
      headers: { Authorization: "Bearer test-token" },
    });
    assert.equal(response.status, 200);
    const csv = await response.text();
    assert.match(csv, /row-0/);
    assert.match(csv, /row-100/);
  });
  await new Promise<void>((resolve, reject) =>
    upstream.close((error) => error ? reject(error) : resolve()));
});
