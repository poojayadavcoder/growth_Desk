// import { NextResponse } from "next/server";
// import  connectDB  from "@/lib/mongodb";
// import SalesPerson from "@/models/sales";
// get salesman by id
// export async function GET(
//   req: Request,
//   { params }: { params: { id: string } }
// ) {
//   try {
//     await connectDB();

//     const user = await SalesPerson.findById(params.id).select("-password");

//     if (!user) {
//       return NextResponse.json({ error: "Not found" }, { status: 404 });
//     }

//     return NextResponse.json(user);
//   } catch (err) {
//     return NextResponse.json({ error: "Error" }, { status: 500 });
//   }
// }



import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import SalesPerson from "@/models/sales";
import mongoose from "mongoose";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params; // 🔥 IMPORTANT

    await connectDB();

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid salesman id" },
        { status: 400 }
      );
    }

    const user = await SalesPerson.findById(id).select("-password");

    if (!user) {
      return NextResponse.json(
        { error: "Not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(user);
  } catch (err) {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}

// update saleman by id 

// export async function PUT(
//   req: Request,
//   { params }: { params: { id: string } }
// ) {
//   try {
//     await connectDB();
//     const body = await req.json();

//     const updatedUser = await SalesPerson.findByIdAndUpdate(
//       params.id,
//       body,
//       { new: true }
//     ).select("-password");

//     return NextResponse.json(updatedUser);
//   } catch (err) {
//     return NextResponse.json({ error: "Update failed" }, { status: 500 });
//   }
// }




export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params; // 🔥 IMPORTANT

    await connectDB();
    const body = await req.json();

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid salesman id" },
        { status: 400 }
      );
    }

    const updatedUser = await SalesPerson.findByIdAndUpdate(
      id,
      body,
      { new: true }
    ).select("-password");

    if (!updatedUser) {
      return NextResponse.json(
        { error: "Not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(updatedUser);
  } catch (err) {
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}


// delete sales person by id

// export async function DELETE(
//   req: Request,
//   { params }: { params: { id: string } }
// ) {
//   try {
//     await connectDB();
//     await SalesPerson.findByIdAndDelete(params.id);
//     return NextResponse.json({ message: "Deleted successfully" });
//   } catch (err) {
//     return NextResponse.json({ error: "Delete failed" }, { status: 500 });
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

    const deletedLeadSource = await SalesPerson.findByIdAndDelete(id);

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
