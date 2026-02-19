import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/mongodb";
import LeadSource from "@/models/leadsource";

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params; // IMPORTANT (Next.js 16)

    await connectDB();
    const body = await req.json();

    //  ObjectId validation
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid lead source id" },
        { status: 400 }
      );
    }

    const updatedLeadSource = await LeadSource.findByIdAndUpdate(
      id,
      body,
      { new: true }
    );

    if (!updatedLeadSource) {
      return NextResponse.json(
        { error: "Lead source not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(updatedLeadSource, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: "Lead source update failed" },
      { status: 500 }
    );
  }
}


// DELETE
// export async function DELETE(
//   req: Request,
//   { params }: { params: { id: string } }
// ) {
//   try {
//     await connectDB();

//     const deleted = await LeadSource.findByIdAndDelete(params.id);

//     if (!deleted) {
//       return NextResponse.json(
//         { message: "Lead Source not found" },
//         { status: 404 }
//       );
//     }

//     return NextResponse.json(
//       { success: true, message: "Deleted successfully" },
//       { status: 200 }
//     );
//   } catch (err: any) {
//     return NextResponse.json(
//       { success: false, message: err.message },
//       { status: 500 }
//     );
//   }
// }
export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params; // 🔥 IMPORTANT (Next.js 16)

    await connectDB();

    // ✅ ObjectId validation
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid lead source id" },
        { status: 400 }
      );
    }

    const deletedLeadSource = await LeadSource.findByIdAndDelete(id);

    if (!deletedLeadSource) {
      return NextResponse.json(
        { error: "Lead source not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, message: "Deleted successfully" },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: "Lead source delete failed" },
      { status: 500 }
    );
  }
}
