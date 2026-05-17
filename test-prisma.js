const { PrismaClient } = require("./src/generated/prisma/client");
require("dotenv").config();

try {
  const prisma = new PrismaClient({
    datasourceUrl: process.env.DATABASE_URL,
  });
  console.log("Success with datasourceUrl!");
} catch (e) {
  console.error("Failed with datasourceUrl", e.message);
}
