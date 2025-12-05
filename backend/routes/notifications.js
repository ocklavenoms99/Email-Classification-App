import express from "express";
import {
  createNotification,
  getNotificationsByUser,
  markAsRead,
  markAllAsRead,
  deleteNotification,
} from "../controllers/NotificationController.js";

const router = express.Router();

router.post("/", createNotification);
router.get("/user/:userId", getNotificationsByUser);
router.put("/:notificationId/read", markAsRead);
router.put("/mark-all-read", markAllAsRead);
router.delete("/:notificationId", deleteNotification);

export default router;


