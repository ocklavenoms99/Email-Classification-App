import mongoose from "mongoose";

const emailSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    gmailId: { type: String, unique: true, sparse: true }, // Gmail message ID
    subject: String,
    from: String,
    date: String,
    snippet: String,
    predictionProbability: { type: Number, default: null }, // percent
    classification: {
      type: String,
      enum: ["SAFE", "FRAUD", "UNKNOWN"],
      default: "UNKNOWN",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Email", emailSchema);
