import { Router } from "express";
import { verifyWebhook, handleIncomingMessage } from "../whatsapp/webhook.controller";
import { handleRailWebhook } from "../webhooks/rail-webhook.controller";

export const router = Router();

router.get("/health", (_req, res) => res.json({ status: "ok" }));

// --- WhatsApp ---
router.get("/webhooks/whatsapp", verifyWebhook);
router.post("/webhooks/whatsapp", handleIncomingMessage);

// --- Rail callbacks ---
router.post("/webhooks/rails/mtn-momo", handleRailWebhook("mtn_momo"));
router.post("/webhooks/rails/zain-mgurush", handleRailWebhook("zain_mgurush"));
router.post("/webhooks/rails/digitel-money", handleRailWebhook("digitel_money"));
router.post("/webhooks/rails/ecobank", handleRailWebhook("ecobank"));
router.post("/webhooks/rails/stanbic", handleRailWebhook("stanbic"));
router.post("/webhooks/rails/equity", handleRailWebhook("equity"));
