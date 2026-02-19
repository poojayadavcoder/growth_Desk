import connectToDatabase from "./lib/mongodb";
import Lead from "./models/lead";
import mongoose from "mongoose";

async function checkLeads() {
  await connectToDatabase();
  const count = await Lead.countDocuments({ isDeleted: false });
  const sample = await Lead.findOne({ isDeleted: false }).select("name phone isWon");
  console.log({ count, sample });
  process.exit(0);
}

checkLeads();
