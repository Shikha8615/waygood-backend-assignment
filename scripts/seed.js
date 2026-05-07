/**
 * Seed script – populates the database with sample universities, programs, and users.
 * Run: node scripts/seed.js
 */
require("dotenv").config();
const mongoose = require("mongoose");
const University = require("../src/models/University");
const Program = require("../src/models/Program");
const User = require("../src/models/User");

const universities = [
  { name: "University of Toronto", country: "Canada", city: "Toronto", ranking: 18, acceptanceRate: 43, established: 1827, description: "Canada's top-ranked research university." },
  { name: "University of Melbourne", country: "Australia", city: "Melbourne", ranking: 14, acceptanceRate: 70, established: 1853, description: "Leading research university in Australia." },
  { name: "University of Edinburgh", country: "UK", city: "Edinburgh", ranking: 22, acceptanceRate: 44, established: 1583, description: "Ancient and world-renowned Scottish university." },
  { name: "TU Munich", country: "Germany", city: "Munich", ranking: 37, acceptanceRate: 8, established: 1868, description: "Germany's top technical university." },
  { name: "McGill University", country: "Canada", city: "Montreal", ranking: 31, acceptanceRate: 46, established: 1821, description: "Bilingual, globally recognized Canadian institution." },
  { name: "University of Auckland", country: "New Zealand", city: "Auckland", ranking: 85, acceptanceRate: 60, established: 1883, description: "New Zealand's premier research-intensive university." },
];

const buildPrograms = (uniMap) => [
  // Toronto
  { university: uniMap["University of Toronto"], name: "MSc Computer Science", degree: "Master", fieldOfStudy: "Computer Science", duration: 24, tuitionFee: 22000, country: "Canada", intake: ["Fall", "Winter"], ieltsRequirement: 6.5, scholarshipsAvailable: true },
  { university: uniMap["University of Toronto"], name: "MBA", degree: "Master", fieldOfStudy: "Business Administration", duration: 24, tuitionFee: 38000, country: "Canada", intake: ["Fall"], ieltsRequirement: 7.0, scholarshipsAvailable: false },
  // Melbourne
  { university: uniMap["University of Melbourne"], name: "Master of Information Technology", degree: "Master", fieldOfStudy: "Information Technology", duration: 24, tuitionFee: 28000, country: "Australia", intake: ["Fall", "Spring"], ieltsRequirement: 6.5, scholarshipsAvailable: true },
  { university: uniMap["University of Melbourne"], name: "Bachelor of Commerce", degree: "Bachelor", fieldOfStudy: "Business Administration", duration: 36, tuitionFee: 24000, country: "Australia", intake: ["Fall"], ieltsRequirement: 6.0, scholarshipsAvailable: false },
  // Edinburgh
  { university: uniMap["University of Edinburgh"], name: "MSc Artificial Intelligence", degree: "Master", fieldOfStudy: "Artificial Intelligence", duration: 12, tuitionFee: 26000, country: "UK", intake: ["Fall"], ieltsRequirement: 6.5, scholarshipsAvailable: true },
  { university: uniMap["University of Edinburgh"], name: "BSc Computer Science", degree: "Bachelor", fieldOfStudy: "Computer Science", duration: 48, tuitionFee: 21000, country: "UK", intake: ["Fall"], ieltsRequirement: 6.0, scholarshipsAvailable: false },
  // TU Munich
  { university: uniMap["TU Munich"], name: "MSc Robotics", degree: "Master", fieldOfStudy: "Robotics", duration: 24, tuitionFee: 2500, country: "Germany", intake: ["Fall", "Spring"], ieltsRequirement: 6.0, scholarshipsAvailable: true },
  { university: uniMap["TU Munich"], name: "MSc Data Engineering", degree: "Master", fieldOfStudy: "Data Science", duration: 24, tuitionFee: 2500, country: "Germany", intake: ["Fall"], ieltsRequirement: 6.0, scholarshipsAvailable: false },
  // McGill
  { university: uniMap["McGill University"], name: "MSc Data Science", degree: "Master", fieldOfStudy: "Data Science", duration: 18, tuitionFee: 19000, country: "Canada", intake: ["Fall", "Winter"], ieltsRequirement: 6.5, scholarshipsAvailable: true },
  // Auckland
  { university: uniMap["University of Auckland"], name: "Master of Engineering", degree: "Master", fieldOfStudy: "Engineering", duration: 24, tuitionFee: 18000, country: "New Zealand", intake: ["Fall", "Spring"], ieltsRequirement: 6.0, scholarshipsAvailable: false },
];

const users = [
  { name: "Admin User",       email: "admin@waygood.com",    password: "Admin@123",    role: "admin" },
  { name: "Sarah Counselor",  email: "counselor@waygood.com",password: "Counsel@123",  role: "counselor" },
  { name: "Raj Kumar",        email: "raj@student.com",      password: "Student@123",  role: "student", profile: { preferredCountries: ["Canada", "UK"], fieldOfStudy: "Computer Science", budget: 25000, intake: "Fall", ieltsScore: 7.0 } },
  { name: "Priya Sharma",     email: "priya@student.com",    password: "Student@123",  role: "student", profile: { preferredCountries: ["Germany", "Australia"], fieldOfStudy: "Data Science", budget: 20000, intake: "Fall", ieltsScore: 6.5 } },
];

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    // Clear
    await Promise.all([University.deleteMany(), Program.deleteMany(), User.deleteMany()]);
    console.log("Cleared existing data");

    // Seed universities
    const createdUnis = await University.insertMany(universities);
    const uniMap = Object.fromEntries(createdUnis.map((u) => [u.name, u._id]));
    console.log(`Seeded ${createdUnis.length} universities`);

    // Seed programs
    const programs = buildPrograms(uniMap);
    const createdPrograms = await Program.insertMany(programs);
    console.log(`Seeded ${createdPrograms.length} programs`);

    // Seed users
    for (const u of users) {
      await User.create(u); // use create() so pre-save hook hashes passwords
    }
    console.log(`Seeded ${users.length} users`);

    console.log("\n✅ Seed complete!");
    console.log("Test accounts:");
    users.forEach((u) => console.log(`  ${u.role}: ${u.email} / ${u.password}`));
  } catch (err) {
    console.error("Seed error:", err);
  } finally {
    await mongoose.disconnect();
  }
})();
