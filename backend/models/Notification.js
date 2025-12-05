import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: { 
      type: String, 
      enum: ["EMAIL", "SECURITY", "SYSTEM", "FRAUD_ALERT"], 
      default: "SYSTEM" 
    },
    isRead: { type: Boolean, default: false },
    metadata: {
      emailId: String, // Reference to email if notification is about an email
      classification: String, // SAFE/FRAUD if it's about email classification
      probability: Number, // AI prediction probability if available
    },
  },
  { timestamps: true }
);

export default mongoose.model("Notification", notificationSchema);


