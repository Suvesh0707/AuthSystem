import express from "express";
import {
  createPaymentOrder,
  verifyPaymentAndCreateOrder,
  getMyOrders,
  getOrderById,
} from "../controllers/order.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(protect);

router.post("/create-payment-order", createPaymentOrder);
router.post("/verify-payment", verifyPaymentAndCreateOrder);
router.get("/", getMyOrders);
router.get("/:id", getOrderById);

export default router;
