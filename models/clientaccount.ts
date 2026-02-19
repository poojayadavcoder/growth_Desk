import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IClientAccount extends Document {
  lead?: Types.ObjectId;
  email: string;
  passwordHash: string;
  meta?: any;
  createdAt?: Date;
  updatedAt?: Date;
}

const ClientAccountSchema: Schema<IClientAccount> = new Schema(
  {
    lead: { type: Types.ObjectId, ref: "Lead" },

    email: { type: String, required: true, unique: true },

    passwordHash: { type: String, required: true },

    meta: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

const ClientAccount: Model<IClientAccount> =
  mongoose.models.ClientAccount ||
  mongoose.model<IClientAccount>("ClientAccount", ClientAccountSchema);

export default ClientAccount;
