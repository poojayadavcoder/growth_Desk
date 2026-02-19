import connectDB  from "@/lib/mongodb";
import Lead from "@/models/lead";
import GeneratedDocument from "@/models/document";
import Project from "@/models/project";
import LeadStage from "@/models/leadstage";
import { NextResponse } from "next/server";

export async function GET() {
  await connectDB();

  // Find the "Deal Closed" stage ID
  const dealClosedStage = await LeadStage.findOne({ name: /deal closed/i }).select("_id");
  const dealClosedStageId = dealClosedStage?._id;

  const leads = await Lead.countDocuments({ isDeleted: false });
  const proposals = await GeneratedDocument.countDocuments({
    status: { $in: ["sent", "approved"] },
  });
  
  // Count won deals based on Deal Closed stage
  const wonDeals = await Lead.countDocuments({
    isDeleted: false,
    ...(dealClosedStageId ? { stage: dealClosedStageId } : { isWon: true }),
  });

  return NextResponse.json({
    leads,
    proposals,
    wonDeals,
  });
}
