import mongoose, { Schema } from "mongoose";

const companySchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: "users", required: true, unique: true },
    name: { type: String, required: true },
    logo: { type: String, default: "" },
    website: String,
    industry: String,
    size: String,
    location: String,
    about: { type: String, maxlength: 1000 },
    verified: { type: Boolean, default: false },
    team: [{ user: { type: Schema.Types.ObjectId, ref: "users" }, role: { type: String, default: "member" } }],
  },
  { timestamps: true }
);

export const companyModel = mongoose.model("companies", companySchema);
