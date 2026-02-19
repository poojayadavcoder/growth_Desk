/* eslint-disable @typescript-eslint/no-explicit-any */
import  connectDB from "@/lib/mongodb";
import LeadInteraction from "@/models/leadinteraction";
import { NextResponse } from "next/server";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await connectDB();
  const { id } = await params;

  const timeline = await LeadInteraction.find({ lead: id })
    .sort({ createdAt: -1 })
    .limit(20);

  return NextResponse.json(timeline);
}
