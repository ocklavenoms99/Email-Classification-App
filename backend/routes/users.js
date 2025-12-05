
import express from "express";
import { createOrUpdateUser, getUsers } from "../controllers/UserController.js";

const router = express.Router();

router.post("/", createOrUpdateUser);
router.get("/", getUsers);

export default router;
