/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import LeadStage from "@/models/leadstage";

// CREATE Lead Stage(s)
export async function POST(req: Request) {
  try {
    await connectDB();
    const body = await req.json();

    // Support single name or array of names
    const names = body.names || (body.name ? [body.name] : []);

    if (!names || names.length === 0) {
      return NextResponse.json(
        { message: "Name or names array is required" },
        { status: 400 }
      );
    }

    const results = [];
    for (const name of names) {
      if (!name) continue;
      
      const exists = await LeadStage.findOne({ name });
      if (!exists) {
        const leadStage = await LeadStage.create({ name });
        results.push(leadStage);
      }
    }

    return NextResponse.json(
      { success: true, count: results.length, data: results },
      { status: 201 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message },
      { status: 500 }
    );
  }
}

// GET ALL
export async function GET() {
  try {
    await connectDB();
    const stages = await LeadStage.find().sort({ createdAt: 1 });
    
    // Return simple array or data structure
    return NextResponse.json({ success: true, data: stages }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message },
      { status: 500 }
    );
  }
}
