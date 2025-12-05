import express from "express";
import { saveEmail, getEmailsByUser, uploadEmails } from "../controllers/EmailController.js";

const router = express.Router();

router.post("/", saveEmail);
router.post("/upload", uploadEmails);
router.get("/:userId", getEmailsByUser);

export default router;
