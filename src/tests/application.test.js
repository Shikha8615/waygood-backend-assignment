const request = require("supertest");
const mongoose = require("mongoose");

process.env.MONGO_URI = process.env.TEST_MONGO_URI || "mongodb://localhost:27017/waygood_test2";
process.env.JWT_SECRET = "test_secret";
process.env.NODE_ENV = "test";

const app = require("../server");
const User = require("../models/User");
const University = require("../models/University");
const Program = require("../models/Program");
const Application = require("../models/Application");

let studentToken, counselorToken, programId, applicationId;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User.deleteMany(), University.deleteMany(), Program.deleteMany(), Application.deleteMany()]);

  // Create users
  const [sRes, cRes] = await Promise.all([
    request(app).post("/api/auth/register").send({ name: "Student", email: "s@test.com", password: "Pass@1234" }),
    request(app).post("/api/auth/register").send({ name: "Counselor", email: "c@test.com", password: "Pass@1234" }),
  ]);
  studentToken = sRes.body.data.token;
  // Manually elevate counselor role
  await User.findByIdAndUpdate(sRes.body.data.user.id, {});
  await User.findOneAndUpdate({ email: "c@test.com" }, { role: "counselor" });
  const loginRes = await request(app).post("/api/auth/login").send({ email: "c@test.com", password: "Pass@1234" });
  counselorToken = loginRes.body.data.token;

  // Create a program
  const uni = await University.create({ name: "Test Uni", country: "Canada", ranking: 50 });
  const prog = await Program.create({
    university: uni._id, name: "MSc Test", degree: "Master",
    fieldOfStudy: "CS", duration: 24, tuitionFee: 20000,
    country: "Canada", intake: ["Fall"],
  });
  programId = prog._id.toString();
});

afterAll(async () => {
  await Promise.all([User.deleteMany(), University.deleteMany(), Program.deleteMany(), Application.deleteMany()]);
  await mongoose.connection.close();
});

describe("Application workflow", () => {
  test("Student can apply to a program", async () => {
    const res = await request(app).post("/api/applications")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ programId });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.status).toBe("Applied");
    applicationId = res.body.data._id;
  });

  test("Duplicate application is rejected", async () => {
    const res = await request(app).post("/api/applications")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ programId });
    expect(res.statusCode).toBe(409);
  });

  test("Student can fetch their applications", async () => {
    const res = await request(app).get("/api/applications")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  test("Counselor can update status: Applied → UnderReview", async () => {
    const res = await request(app)
      .patch(`/api/applications/${applicationId}/status`)
      .set("Authorization", `Bearer ${counselorToken}`)
      .send({ status: "UnderReview", note: "Docs verified" });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.status).toBe("UnderReview");
    expect(res.body.data.statusHistory.length).toBe(2);
  });

  test("Invalid status transition is rejected", async () => {
    const res = await request(app)
      .patch(`/api/applications/${applicationId}/status`)
      .set("Authorization", `Bearer ${counselorToken}`)
      .send({ status: "Accepted" }); // UnderReview → Accepted not allowed
    expect(res.statusCode).toBe(422);
  });

  test("Student can withdraw application", async () => {
    const res = await request(app)
      .patch(`/api/applications/${applicationId}/withdraw`)
      .set("Authorization", `Bearer ${studentToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.status).toBe("Withdrawn");
  });
});
