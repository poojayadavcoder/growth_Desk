/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import LeadSource from "@/models/leadsource";

//  CREATE Lead Source
export async function POST(req: Request) {
  try {
    await connectDB();
    const { name, meta } = await req.json();

    if (!name) {
      return NextResponse.json(
        { message: "Name is required" },
        { status: 400 }
      );
    }

    const exists = await LeadSource.findOne({ name });
    if (exists) {
      return NextResponse.json(
        { message: "Lead Source already exists" },
        { status: 409 }
      );
    }

    const leadSource = await LeadSource.create({ name, meta });

    return NextResponse.json(
      { success: true, data: leadSource },
      { status: 201 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message },
      { status: 500 }
    );
  }
}

//  GET ALL (Dropdown use)
export async function GET() {
  try {
    await connectDB();
    const data = await LeadSource.find().sort({ createdAt: -1 });

    return NextResponse.json({ success: true, data }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err.message },
      { status: 500 }
    );
  }
}
