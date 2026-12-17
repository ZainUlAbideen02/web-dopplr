import assert from "node:assert/strict";
import test from "node:test";
import { app } from "../src/index";

test("reports health endpoint", async () => {
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  assert(address && typeof address === "object");
  const response = await fetch(`http://127.0.0.1:${address.port}/health`);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).status, "alive");
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test("exports are explicitly reserved", async () => {
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  assert(address && typeof address === "object");
  const response = await fetch(`http://127.0.0.1:${address.port}/exports`);
  assert.equal(response.status, 501);
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});
