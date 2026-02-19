import "dotenv/config";
import connectToDatabase from "./lib/mongodb";
import Lead from "./models/lead";
import LeadStage from "./models/leadstage";
import mongoose from "mongoose";

async function seedDealClosed() {
  try {
    await connectToDatabase();
    console.log("Connected to cloud database.");

    // 1. Find or create "Deal Closed" stage
    let dealClosedStage = await LeadStage.findOne({
      name: { $regex: /^deal closed$/i },
    });

    if (!dealClosedStage) {
      dealClosedStage = await LeadStage.create({
        name: "Deal Closed",
      });
      console.log("Created 'Deal Closed' stage.");
    } else {
      dealClosedStage.name = "Deal Closed"; // Normalize name
      await dealClosedStage.save();
      console.log("Found and normalized existing 'Deal Closed' stage.");
    }

    // 2. Update all leads where isWon is true
    // Also set temperature to 'won' and stage to dealClosedStage
    const result = await Lead.updateMany(
      { isWon: true, isDeleted: false },
      { 
        $set: { 
          stage: dealClosedStage._id,
          temperature: "won" 
        } 
      }
    );

    console.log(`Updated ${result.modifiedCount} leads to 'Deal Closed' stage.`);

    const count = await Lead.countDocuments({ isWon: true, isDeleted: false });
    console.log(`Total Won leads in system: ${count}`);

    process.exit(0);
  } catch (error) {
    console.error("Seeding error:", error);
    process.exit(1);
  }
}

seedDealClosed();
