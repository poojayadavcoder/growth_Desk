import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IAttendance extends Document {
  employee: Types.ObjectId;
  date: Date;
  status: "present" | "absent" | "half-day" | "leave";
  checkIn?: Date;
  checkOut?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const AttendanceSchema: Schema<IAttendance> = new Schema(
  {
    employee: { type: Schema.Types.ObjectId, ref: "Employee", required: true },
    date: { type: Date, required: true },
    status: {
      type: String,
      enum: ["present", "absent", "half-day", "leave"],
      required: true,
      default: "present"
    },
    checkIn: { type: Date },
    checkOut: { type: Date },
    notes: { type: String },
  },
  { timestamps: true }
);

// Compound index to prevent duplicate attendance records for the same employee on the same day
AttendanceSchema.index({ employee: 1, date: 1 }, { unique: true });

const Attendance: Model<IAttendance> =
  mongoose.models.Attendance || mongoose.model<IAttendance>("Attendance", AttendanceSchema);

export default Attendance;
