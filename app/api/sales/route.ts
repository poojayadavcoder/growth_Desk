import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import  connectDB from "@/lib/mongodb";
import SalesPerson from "@/models/sales";
// create salesman
export async function POST(req: Request) {
  try {
    await connectDB();
    const body = await req.json();

    const { name, phone, email, password, role } = body;

    // duplicate check
    const exists = await SalesPerson.findOne({
      $or: [{ phone }, { email }],
    });

    if (exists) {
      return NextResponse.json(
        { error: "Sales person already exists" },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const salesPerson = await SalesPerson.create({
      name,
      phone,
      email,
      role,
      password: hashedPassword,
    });

    return NextResponse.json(salesPerson, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
} 


// get all salesman
export async function GET() {
  try {
    await connectDB();
    const users = await SalesPerson.find().select("-password");
    return NextResponse.json(users);
  } catch (err) {
    return NextResponse.json({ error: "Failed to fetch" }, { status: 500 });
  }
}
