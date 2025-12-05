import Email from "../models/Email.js";
import User from "../models/User.js";
import { predictBatch } from "../services/ai.js";

export const saveEmail = async (req, res) => {
  try {
    const { userId, subject, from, date, snippet, classification } = req.body;

    const email = new Email({
      user: userId,
      subject,
      from,
      date,
      snippet,
      classification,
    });

    await email.save();
    res.json(email);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const uploadEmails = async (req, res) => {
  try {
    const { emails, userEmail, userId } = req.body;

    if (!emails || !Array.isArray(emails)) {
      return res.status(400).json({ error: "Emails array is required" });
    }

    // Find user by id first, then fallback to email
    let user = null;
    if (userId) {
      user = await User.findById(userId);
    }
    if (!user && userEmail) {
      user = await User.findOne({ email: userEmail });
    }
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Prepare batch for AI classification of unknown/new emails
    const savedEmails = [];
    const createdEmails = [];
    const updatedEmails = [];
    const toClassifyTexts = [];
    const toClassifyIndices = [];
    for (let idx = 0; idx < emails.length; idx++) {
      const emailData = emails[idx];
      const existingEmail = await Email.findOne({
        user: user._id,
        $or: [
          { gmailId: emailData.id },
          { subject: emailData.subject, from: emailData.from, date: emailData.date },
        ],
      });

      if (!existingEmail) {
        const email = new Email({
          user: user._id,
          gmailId: emailData.id,
          subject: emailData.subject,
          from: emailData.from,
          date: emailData.date,
          snippet: emailData.snippet,
          classification: "UNKNOWN",
        });
        await email.save();
        savedEmails.push(email);
        createdEmails.push(email);
        toClassifyTexts.push(`${email.subject} ${email.snippet || ""}`);
        toClassifyIndices.push(savedEmails.length - 1);
      } else if (existingEmail.classification === "UNKNOWN") {
        // Add for re-classification if still UNKNOWN
        toClassifyTexts.push(`${existingEmail.subject} ${existingEmail.snippet || ""}`);
        savedEmails.push(existingEmail);
        toClassifyIndices.push(savedEmails.length - 1);
        updatedEmails.push(existingEmail);
      }
    }

    // Run AI classification once for all candidates
    if (toClassifyTexts.length > 0) {
      const predictions = await predictBatch(toClassifyTexts);
      for (let i = 0; i < predictions.length; i++) {
        const { label, probability } = predictions[i];
        const savedIdx = toClassifyIndices[i];
        const emailDoc = savedEmails[savedIdx];
        emailDoc.classification = label;
        emailDoc.predictionProbability = probability;
        await emailDoc.save();
      }
    }

    res.json({ 
      message: `Successfully processed ${emails.length} emails`,
      saved: savedEmails.length,
      skipped: emails.length - savedEmails.length,
      emails: savedEmails,
      createdEmails,
      updatedEmails
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getEmailsByUser = async (req, res) => {
  try {
    const emails = await Email.find({ user: req.params.userId }).sort({
      createdAt: -1,
    });
    res.json(emails);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
