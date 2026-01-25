import asyncHandler from "express-async-handler";
import Order from "../models/order.model.js";
import Cart from "../models/cart.model.js";
import Address from "../models/address.model.js";
import Perfume from "../models/perfume.model.js";
import Razorpay from "razorpay";
import crypto from "crypto";

const razorpay =
  process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
    ? new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
      })
    : null;

/* =========================
   CREATE RAZORPAY ORDER (checkout step 1)
========================= */
export const createPaymentOrder = asyncHandler(async (req, res) => {
  const { addressId } = req.body;

  if (!addressId) {
    return res.status(400).json({ success: false, message: "Address is required" });
  }

  const address = await Address.findOne({
    _id: addressId,
    user: req.user._id,
  });
  if (!address) {
    return res.status(404).json({ success: false, message: "Address not found" });
  }

  const cart = await Cart.findOne({ user: req.user._id }).populate("items.perfume");
  if (!cart || !cart.items.length) {
    return res.status(400).json({ success: false, message: "Cart is empty" });
  }

  let totalPrice = 0;
  const orderItems = [];
  for (const it of cart.items) {
    const p = it.perfume;
    if (!p || !p.isActive) continue;
    const qty = it.quantity || 1;
    if (qty > (p.stock || 0)) {
      return res.status(400).json({
        success: false,
        message: `"${p.name}" only ${p.stock} available`,
      });
    }
    const price = p.price * qty;
    totalPrice += price;
    orderItems.push({ perfume: p._id, quantity: qty, price: p.price });
  }

  if (orderItems.length === 0) {
    return res.status(400).json({ success: false, message: "No valid items in cart" });
  }

  const amountInPaise = Math.round(totalPrice * 100);

  if (!razorpay) {
    return res.status(503).json({
      success: false,
      message:
        "Payment not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env",
    });
  }

  const options = {
    amount: amountInPaise,
    currency: "INR",
    receipt: `order_${req.user._id}_${Date.now()}`,
  };

  const razorpayOrder = await razorpay.orders.create(options);

  res.status(201).json({
    success: true,
    orderId: razorpayOrder.id,
    amount: amountInPaise,
    currency: "INR",
    key: process.env.RAZORPAY_KEY_ID,
    orderItems,
    totalPrice,
    addressId,
  });
});

/* =========================
   VERIFY PAYMENT & CREATE ORDER (checkout step 2)
========================= */
export const verifyPaymentAndCreateOrder = asyncHandler(async (req, res) => {
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    addressId,
  } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !addressId) {
    return res.status(400).json({
      success: false,
      message: "Missing payment or address details",
    });
  }

  const address = await Address.findOne({
    _id: addressId,
    user: req.user._id,
  });
  if (!address) {
    return res.status(404).json({ success: false, message: "Address not found" });
  }

  const cart = await Cart.findOne({ user: req.user._id }).populate("items.perfume");
  if (!cart || !cart.items.length) {
    return res.status(400).json({ success: false, message: "Cart is empty" });
  }

  let totalPrice = 0;
  const orderItems = [];
  for (const it of cart.items) {
    const p = it.perfume;
    if (!p || !p.isActive) continue;
    const qty = it.quantity || 1;
    if (qty > (p.stock || 0)) {
      return res.status(400).json({
        success: false,
        message: `"${p.name}" only ${p.stock} available`,
      });
    }
    const price = p.price * qty;
    totalPrice += price;
    orderItems.push({ perfume: p._id, quantity: qty, price: p.price });
  }

  if (orderItems.length === 0) {
    return res.status(400).json({ success: false, message: "No valid items in cart" });
  }

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    return res.status(503).json({
      success: false,
      message: "Payment not configured",
    });
  }

  const body = razorpay_order_id + "|" + razorpay_payment_id;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("hex");

  if (expected !== razorpay_signature) {
    return res.status(400).json({
      success: false,
      message: "Payment verification failed",
    });
  }

  const order = await Order.create({
    user: req.user._id,
    items: orderItems,
    address: addressId,
    totalPrice,
    status: "placed",
    paymentStatus: "paid",
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
  });

  for (const it of orderItems) {
    await Perfume.findByIdAndUpdate(it.perfume, {
      $inc: { stock: -it.quantity, sold: it.quantity },
    });
  }

  cart.items = [];
  await cart.save();

  const populated = await Order.findById(order._id)
    .populate("items.perfume")
    .populate("address");

  res.status(201).json({ success: true, order: populated });
});

/* =========================
   GET MY ORDERS
========================= */
export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id })
    .populate("items.perfume")
    .populate("address")
    .sort({ createdAt: -1 });

  res.json({ success: true, orders });
});

/* =========================
   GET ORDER BY ID
========================= */
export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findOne({
    _id: req.params.id,
    user: req.user._id,
  })
    .populate("items.perfume")
    .populate("address");

  if (!order) {
    return res.status(404).json({ success: false, message: "Order not found" });
  }

  res.json({ success: true, order });
});
