import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import dotenv from "dotenv";
import { createApp } from "../app.js";
import { connectDB, disconnectDB } from "../config/db.js";
import Task from "../models/Task.js";
import TimetableSlot from "../models/TimetableSlot.js";
import User from "../models/User.js";

dotenv.config();

// Use a test-only JWT secret if not configured in server/.env so auth middleware can be verified
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length < 16) {
  process.env.JWT_SECRET = "devtrack-automated-test-secret-key-2026";
}

let server;
let baseUrl;
let dbConnected = false;

const hasRealMongoUri =
  Boolean(process.env.MONGO_URI) &&
  !process.env.MONGO_URI.includes("<username>") &&
  !process.env.MONGO_URI.includes("<password>") &&
  !process.env.MONGO_URI.includes("<cluster-url>");

const createdTaskIds = [];
const createdSlotIds = [];
const createdUserIds = [];

async function apiRequest(path, options = {}, token = null) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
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
  if (dbConnected) {
    if (createdTaskIds.length > 0) {
      await Task.deleteMany({ _id: { $in: createdTaskIds } });
    }
    if (createdSlotIds.length > 0) {
      await TimetableSlot.deleteMany({ _id: { $in: createdSlotIds } });
    }
    if (createdUserIds.length > 0) {
      await User.deleteMany({ _id: { $in: createdUserIds } });
    }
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

test("Private task endpoints reject unauthenticated requests with 401", async () => {
  const listRes = await apiRequest("/api/tasks");
  assert.equal(listRes.status, 401);
  assert.equal(listRes.body.success, false);

  const statsRes = await apiRequest("/api/tasks/stats");
  assert.equal(statsRes.status, 401);
  assert.equal(statsRes.body.success, false);

  const createRes = await apiRequest("/api/tasks", {
    method: "POST",
    body: JSON.stringify({ title: "Unauthorized task" }),
  });
  assert.equal(createRes.status, 401);
});

test("GET /api/auth/me rejects invalid Bearer token with 401", async () => {
  const { status, body } = await apiRequest("/api/auth/me", {}, "invalid.jwt.token");
  assert.equal(status, 401);
  assert.equal(body.success, false);
});

test("POST /api/auth/register rejects invalid name, email, and short password with 400", async () => {
  const { status, body } = await apiRequest("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name: "A", email: "not-an-email", password: "123" }),
  });
  assert.equal(status, 400);
  assert.equal(body.success, false);
  assert.ok(Array.isArray(body.errors) && body.errors.length === 3);
});

test("POST /api/auth/login rejects missing credentials with 400", async () => {
  const { status, body } = await apiRequest("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: "", password: "" }),
  });
  assert.equal(status, 400);
  assert.equal(body.success, false);
});

test("Malformed JSON body returns 400 without exposing internals", async () => {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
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

test("Full auth, validation, CRUD, stats, and two-user isolation workflow (requires MONGO_URI)", async (t) => {
  if (!dbConnected) {
    t.skip("Configure a live MONGO_URI in server/.env to run MongoDB auth + CRUD integration tests.");
    return;
  }

  const stamp = Date.now();
  const userAEmail = `devtrack-test-a-${stamp}@example.com`;
  const userBEmail = `devtrack-test-b-${stamp}@example.com`;

  // 1. Register User A
  const regA = await apiRequest("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      name: "Test User A",
      email: userAEmail,
      password: "Password123!",
    }),
  });
  assert.equal(regA.status, 201);
  assert.equal(regA.body.success, true);
  assert.equal(regA.body.data.user.passwordHash, undefined);
  const tokenA = regA.body.data.token;
  createdUserIds.push(regA.body.data.user.id);

  // 2. Duplicate registration rejected with 409
  const dupReg = await apiRequest("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      name: "Duplicate User",
      email: userAEmail,
      password: "Password123!",
    }),
  });
  assert.equal(dupReg.status, 409);

  // 3. Wrong password rejected with 401
  const badLogin = await apiRequest("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: userAEmail, password: "WrongPassword!" }),
  });
  assert.equal(badLogin.status, 401);

  // 4. Valid login works & /api/auth/me returns profile
  const loginA = await apiRequest("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: userAEmail, password: "Password123!" }),
  });
  assert.equal(loginA.status, 200);
  const meA = await apiRequest("/api/auth/me", {}, loginA.body.data.token);
  assert.equal(meA.status, 200);
  assert.equal(meA.body.data.user.email, userAEmail);

  // 5. Validation checks with authenticated token
  const emptyTitleRes = await apiRequest(
    "/api/tasks",
    { method: "POST", body: JSON.stringify({ title: "   " }) },
    tokenA
  );
  assert.equal(emptyTitleRes.status, 400);

  const rolloverRes = await apiRequest(
    "/api/tasks",
    { method: "POST", body: JSON.stringify({ title: "Bad date", dueDate: "2026-02-30" }) },
    tokenA
  );
  assert.equal(rolloverRes.status, 400);

  const badEnumRes = await apiRequest(
    "/api/tasks",
    {
      method: "POST",
      body: JSON.stringify({ title: "Bad enum", priority: "Urgent", status: "Archived" }),
    },
    tokenA
  );
  assert.equal(badEnumRes.status, 400);

  const badIdRes = await apiRequest("/api/tasks/not-a-valid-id", {}, tokenA);
  assert.equal(badIdRes.status, 400);

  const badFilterRes = await apiRequest("/api/tasks?status=Unknown", {}, tokenA);
  assert.equal(badFilterRes.status, 400);

  // 6. User A creates a private task
  const createRes = await apiRequest(
    "/api/tasks",
    {
      method: "POST",
      body: JSON.stringify({
        title: "  Private Task A  ",
        description: "Only visible to User A.",
        priority: "High",
        status: "In Progress",
        dueDate: "2026-12-31",
      }),
    },
    tokenA
  );
  assert.equal(createRes.status, 201);
  assert.equal(createRes.body.data.title, "Private Task A");
  const taskId = createRes.body.data._id;
  createdTaskIds.push(taskId);

  // 7. Register User B and verify COMPLETE isolation from User A's dashboard & tasks
  const regB = await apiRequest("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      name: "Test User B",
      email: userBEmail,
      password: "Password456!",
    }),
  });
  assert.equal(regB.status, 201);
  const tokenB = regB.body.data.token;
  createdUserIds.push(regB.body.data.user.id);

  const listB = await apiRequest("/api/tasks", {}, tokenB);
  assert.equal(listB.status, 200);
  assert.equal(listB.body.count, 0);

  const statsB = await apiRequest("/api/tasks/stats", {}, tokenB);
  assert.equal(statsB.status, 200);
  assert.equal(statsB.body.data.total, 0);

  const readOther = await apiRequest(`/api/tasks/${taskId}`, {}, tokenB);
  assert.equal(readOther.status, 404);

  const updateOther = await apiRequest(
    `/api/tasks/${taskId}`,
    { method: "PUT", body: JSON.stringify({ status: "Completed" }) },
    tokenB
  );
  assert.equal(updateOther.status, 404);

  const deleteOther = await apiRequest(`/api/tasks/${taskId}`, { method: "DELETE" }, tokenB);
  assert.equal(deleteOther.status, 404);

  // 8. User A can filter, inspect stats, update, and delete their own task
  const filteredA = await apiRequest(
    "/api/tasks?status=In%20Progress&priority=High&search=Private",
    {},
    tokenA
  );
  assert.equal(filteredA.status, 200);
  assert.equal(filteredA.body.count, 1);

  const statsA = await apiRequest("/api/tasks/stats", {}, tokenA);
  assert.equal(statsA.body.data.total, 1);
  assert.equal(statsA.body.data.inProgress, 1);
  assert.equal(statsA.body.data.highPriority, 1);

  const updateA = await apiRequest(
    `/api/tasks/${taskId}`,
    { method: "PUT", body: JSON.stringify({ status: "Completed" }) },
    tokenA
  );
  assert.equal(updateA.status, 200);
  assert.equal(updateA.body.data.status, "Completed");

  const deleteA = await apiRequest(`/api/tasks/${taskId}`, { method: "DELETE" }, tokenA);
  assert.equal(deleteA.status, 200);
  createdTaskIds.splice(createdTaskIds.indexOf(taskId), 1);

  const afterDelete = await apiRequest(`/api/tasks/${taskId}`, {}, tokenA);
  assert.equal(afterDelete.status, 404);

  // 9. Personal Study Timetable: auth guard, validation, overlap 409, toggle, isolation, delete
  const unauthSlots = await apiRequest("/api/timetable");
  assert.equal(unauthSlots.status, 401);

  const badTimeSlot = await apiRequest(
    "/api/timetable",
    {
      method: "POST",
      body: JSON.stringify({
        dayOfWeek: "Monday",
        startTime: "10:00",
        endTime: "09:00",
        subject: "DSA",
      }),
    },
    tokenA
  );
  assert.equal(badTimeSlot.status, 400);

  const slotA = await apiRequest(
    "/api/timetable",
    {
      method: "POST",
      body: JSON.stringify({
        dayOfWeek: "Monday",
        startTime: "09:00",
        endTime: "10:30",
        subject: "  DSA Practice  ",
        topic: "Graphs BFS/DFS",
        color: "blue",
      }),
    },
    tokenA
  );
  assert.equal(slotA.status, 201);
  assert.equal(slotA.body.data.subject, "DSA Practice");
  const slotId = slotA.body.data._id;
  createdSlotIds.push(slotId);

  // Overlapping slot on Monday for User A must fail with 409
  const overlapSlot = await apiRequest(
    "/api/timetable",
    {
      method: "POST",
      body: JSON.stringify({
        dayOfWeek: "Monday",
        startTime: "10:00",
        endTime: "11:00",
        subject: "DBMS",
      }),
    },
    tokenA
  );
  assert.equal(overlapSlot.status, 409);

  // User B cannot see, edit, or delete User A's timetable slot
  const slotsB = await apiRequest("/api/timetable", {}, tokenB);
  assert.equal(slotsB.status, 200);
  assert.equal(slotsB.body.count, 0);

  const editSlotB = await apiRequest(
    `/api/timetable/${slotId}`,
    { method: "PUT", body: JSON.stringify({ completed: true }) },
    tokenB
  );
  assert.equal(editSlotB.status, 404);

  const deleteSlotB = await apiRequest(`/api/timetable/${slotId}`, { method: "DELETE" }, tokenB);
  assert.equal(deleteSlotB.status, 404);

  // User A can toggle completion and delete their own slot
  const toggleA = await apiRequest(
    `/api/timetable/${slotId}`,
    { method: "PUT", body: JSON.stringify({ completed: true }) },
    tokenA
  );
  assert.equal(toggleA.status, 200);
  assert.equal(toggleA.body.data.completed, true);

  const deleteSlotA = await apiRequest(`/api/timetable/${slotId}`, { method: "DELETE" }, tokenA);
  assert.equal(deleteSlotA.status, 200);
  createdSlotIds.splice(createdSlotIds.indexOf(slotId), 1);
});
