const request = require("supertest");
const mongoose = require("mongoose");

// Use a separate test DB
process.env.MONGO_URI = process.env.TEST_MONGO_URI || "mongodb://localhost:27017/waygood_test";
process.env.JWT_SECRET = "test_secret";
process.env.NODE_ENV = "test";

const app = require("../server");
const User = require("../models/User");

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await User.deleteMany();
});

afterAll(async () => {
  await User.deleteMany();
  await mongoose.connection.close();
});

describe("Auth API", () => {
  const user = { name: "Test User", email: "test@waygood.com", password: "Test@1234" };
  let token;

  test("POST /api/auth/register – creates a new user", async () => {
    const res = await request(app).post("/api/auth/register").send(user);
    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty("token");
    expect(res.body.data.user.email).toBe(user.email);
  });

  test("POST /api/auth/register – rejects duplicate email", async () => {
    const res = await request(app).post("/api/auth/register").send(user);
    expect(res.statusCode).toBe(409);
  });

  test("POST /api/auth/register – fails validation on short password", async () => {
    const res = await request(app).post("/api/auth/register")
      .send({ name: "x", email: "x@x.com", password: "123" });
    expect(res.statusCode).toBe(422);
  });

  test("POST /api/auth/login – valid credentials", async () => {
    const res = await request(app).post("/api/auth/login")
      .send({ email: user.email, password: user.password });
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveProperty("token");
    token = res.body.data.token;
  });

  test("POST /api/auth/login – wrong password", async () => {
    const res = await request(app).post("/api/auth/login")
      .send({ email: user.email, password: "wrongpassword" });
    expect(res.statusCode).toBe(401);
  });

  test("GET /api/auth/me – with valid token", async () => {
    const res = await request(app).get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.email).toBe(user.email);
  });

  test("GET /api/auth/me – without token returns 401", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.statusCode).toBe(401);
  });
});
