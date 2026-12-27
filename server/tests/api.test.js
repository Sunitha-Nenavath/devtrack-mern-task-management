import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import dotenv from "dotenv";
import { createApp } from "../app.js";
import { connectDB, disconnectDB } from "../config/db.js";
import Task from "../models/Task.js";

dotenv.config();

let server;
let baseUrl;
let dbConnected = false;

const hasRealMongoUri =
  Boolean(process.env.MONGO_URI) &&
  !process.env.MONGO_URI.includes("<username>") &&
  !process.env.MONGO_URI.includes("<password>") &&
  !process.env.MONGO_URI.includes("<cluster-url>");

const createdIds = [];

async function apiRequest(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const body = await response.json();
  return { status: response.status, body };
}

before(async () => {
  if (hasRealMongoUri) {
    await connectDB(process.env.MONGO_URI);
    dbConnected = true;
  }

  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (dbConnected && createdIds.length > 0) {
    await Task.deleteMany({ _id: { $in: createdIds } });
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
});

test("GET /api/health returns 200 and server metadata", async () => {
  const { status, body } = await apiRequest("/api/health");
  assert.equal(status, 200);
  assert.equal(body.success, true);
  assert.equal(typeof body.data.database, "string");
});

test("Unknown route returns 404 without stack trace", async () => {
  const { status, body } = await apiRequest("/api/does-not-exist");
  assert.equal(status, 404);
  assert.equal(body.success, false);
  assert.equal(body.stack, undefined);
});

test("POST /api/tasks rejects empty/whitespace title with 400", async () => {
  const { status, body } = await apiRequest("/api/tasks", {
    method: "POST",
    body: JSON.stringify({ title: "   ", priority: "High", status: "Pending" }),
  });
  assert.equal(status, 400);
  assert.equal(body.success, false);
  assert.ok(Array.isArray(body.errors) && body.errors.length > 0);
});

test("POST /api/tasks rejects invalid due date rollover (2026-02-30) with 400", async () => {
  const { status, body } = await apiRequest("/api/tasks", {
    method: "POST",
    body: JSON.stringify({ title: "Check date validation", dueDate: "2026-02-30" }),
  });
  assert.equal(status, 400);
  assert.equal(body.success, false);
});

test("POST /api/tasks rejects invalid priority and status enums with 400", async () => {
  const { status, body } = await apiRequest("/api/tasks", {
    method: "POST",
    body: JSON.stringify({
      title: "Enum validation check",
      priority: "Urgent",
      status: "Archived",
    }),
  });
  assert.equal(status, 400);
  assert.equal(body.success, false);
  assert.ok(body.errors.length >= 2);
});

test("GET /api/tasks/:id rejects invalid MongoDB ObjectId with 400", async () => {
  const { status, body } = await apiRequest("/api/tasks/not-a-valid-id");
  assert.equal(status, 400);
  assert.equal(body.success, false);
});

test("GET /api/tasks rejects invalid filter query parameters with 400", async () => {
  const { status, body } = await apiRequest("/api/tasks?status=Unknown");
  assert.equal(status, 400);
  assert.equal(body.success, false);
});

test("Malformed JSON body returns 400 without exposing internals", async () => {
  const response = await fetch(`${baseUrl}/api/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{invalid json",
  });
  const body = await response.json();
  assert.equal(response.status, 400);
  assert.equal(body.success, false);
  assert.equal(body.stack, undefined);
});

test("connectDB fails cleanly when MONGO_URI is missing or placeholder", async () => {
  await assert.rejects(() => connectDB(""), /MONGO_URI is not set/);
  await assert.rejects(
    () => connectDB("mongodb+srv://<username>:<password>@<cluster-url>/devtrack"),
    /placeholder values/
  );
});

test("Full CRUD, search, filtering, 404, and stats workflow (requires MONGO_URI)", async (t) => {
  if (!dbConnected) {
    t.skip("Configure a live MONGO_URI in server/.env to run MongoDB CRUD integration tests.");
    return;
  }

  // 1. Create valid task
  const createRes = await apiRequest("/api/tasks", {
    method: "POST",
    body: JSON.stringify({
      title: "  DevTrack Automated Test Task  ",
      description: "Verifies create, read, filter, update, stats, and delete.",
      priority: "High",
      status: "In Progress",
      dueDate: "2026-12-31",
    }),
  });
  assert.equal(createRes.status, 201);
  assert.equal(createRes.body.success, true);
  assert.equal(createRes.body.data.title, "DevTrack Automated Test Task");
  const taskId = createRes.body.data._id;
  createdIds.push(taskId);

  // 2. Retrieve all tasks
  const listRes = await apiRequest("/api/tasks");
  assert.equal(listRes.status, 200);
  assert.ok(listRes.body.data.some((task) => task._id === taskId));

  // 3. Retrieve one existing task
  const getOneRes = await apiRequest(`/api/tasks/${taskId}`);
  assert.equal(getOneRes.status, 200);
  assert.equal(getOneRes.body.data._id, taskId);

  // 4. Retrieve nonexistent valid ObjectId -> 404
  const missingId = "000000000000000000000000";
  const missingRes = await apiRequest(`/api/tasks/${missingId}`);
  assert.equal(missingRes.status, 404);
  assert.equal(missingRes.body.success, false);

  // 5. Filter by status, priority, and search
  const filteredRes = await apiRequest(
    "/api/tasks?status=In%20Progress&priority=High&search=Automated%20Test"
  );
  assert.equal(filteredRes.status, 200);
  assert.ok(filteredRes.body.data.some((task) => task._id === taskId));

  // 6. Check dashboard statistics
  const statsRes = await apiRequest("/api/tasks/stats");
  assert.equal(statsRes.status, 200);
  assert.ok(statsRes.body.data.total >= 1);
  assert.ok(statsRes.body.data.inProgress >= 1);
  assert.ok(statsRes.body.data.highPriority >= 1);

  // 7. Update task
  const updateRes = await apiRequest(`/api/tasks/${taskId}`, {
    method: "PUT",
    body: JSON.stringify({ status: "Completed", priority: "Medium" }),
  });
  assert.equal(updateRes.status, 200);
  assert.equal(updateRes.body.data.status, "Completed");
  assert.equal(updateRes.body.data.priority, "Medium");

  // 8. Delete task
  const deleteRes = await apiRequest(`/api/tasks/${taskId}`, { method: "DELETE" });
  assert.equal(deleteRes.status, 200);
  assert.equal(deleteRes.body.success, true);

  // Remove from cleanup list and verify 404 after deletion
  createdIds.splice(createdIds.indexOf(taskId), 1);
  const afterDeleteRes = await apiRequest(`/api/tasks/${taskId}`);
  assert.equal(afterDeleteRes.status, 404);
});
