import express from "express";
import { getEncoding } from "js-tiktoken";
import { getModelConfig } from "../src/modules/pricing/model.registry.js";
import {
  getPricingConfig,
  calculateMaximumReservation,
  calculateActualUsageCredits,
} from "../src/modules/pricing/pricing.registry.js";
import axios from "axios";
import dotenv from "dotenv";

import { verifyToken } from "../middleware/authMiddleware.js";
import { requireEntitlement } from "../middleware/entitlementMiddleware.js";

dotenv.config();

const router = express.Router();

const OPENROUTER_URL =
  "https://openrouter.ai/api/v1/chat/completions";

const MODEL = "openai/gpt-4o-mini";
const MODEL_CONFIG = getModelConfig(MODEL);
const tokenizer = getEncoding("o200k_base");

const COMMON_HEADERS = {
  Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
  "Content-Type": "application/json",
  "HTTP-Referer": process.env.CLIENT_URL || "http://localhost:5173",
  "X-Title": "GOOGIZ AI Tools",
};

const extractOpenRouterUsage = (data) => {
  const usage = data?.usage || {};

  const isValidCount = (value) =>
    Number.isSafeInteger(value) && value >= 0;

  const isValidCost =
    typeof usage.cost === "number" &&
    Number.isFinite(usage.cost) &&
    usage.cost >= 0;

  return {
    providerId: "openrouter",
    modelId: data?.model || MODEL,
    generationId: data?.id || null,

    usageAvailable:
      isValidCount(usage.prompt_tokens) &&
      isValidCount(usage.completion_tokens) &&
      isValidCount(usage.total_tokens),

    promptTokens: isValidCount(usage.prompt_tokens)
      ? usage.prompt_tokens
      : null,

    completionTokens: isValidCount(usage.completion_tokens)
      ? usage.completion_tokens
      : null,

    totalTokens: isValidCount(usage.total_tokens)
      ? usage.total_tokens
      : null,

    providerReportedCost: isValidCost ? usage.cost : null,
    providerCostUnit: isValidCost ? "USD" : null
  };
};
const generateText = async ({
  systemPrompt,
  userPrompt,
  maxTokens = 1500,
}) => {
  if (!process.env.OPENROUTER_API_KEY) {
    throw new Error("AI provider is not configured.");
  }


  if (
    typeof systemPrompt !== "string" ||
    typeof userPrompt !== "string"
  ) {
    throw new Error("Invalid AI prompt.");
  }

  const inputTokens =
    tokenizer.encode(systemPrompt).length +
    tokenizer.encode(userPrompt).length +
    32;

  if (inputTokens > MODEL_CONFIG.maxInputTokens) {
    const error = new Error(
      `Input exceeds the ${MODEL_CONFIG.maxInputTokens} token limit.`
    );
    error.status = 413;
    error.code = "AI_INPUT_TOKEN_LIMIT_EXCEEDED";
    throw error;
  }

  if (
    !Number.isSafeInteger(maxTokens) ||
    maxTokens < 1 ||
    maxTokens > MODEL_CONFIG.maxOutputTokens
  ) {
    throw new Error("Invalid AI output token limit.");
  }
  const response = await axios.post(
    OPENROUTER_URL,
    {
      model: MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      max_tokens: maxTokens,
      temperature: 0.7,
    },
    {
      headers: COMMON_HEADERS,
      timeout: 60000,
    }
  );

  const result = response.data?.choices?.[0]?.message?.content;

  if (typeof result !== "string" || !result.trim()) {
    throw new Error("AI returned an empty response.");
  }

  return {
    text: result.trim(),
    usageMetadata: extractOpenRouterUsage(response.data)
  };
};

const analyzeImage = async (image) => {
  if (!process.env.OPENROUTER_API_KEY) {
    throw new Error("AI provider is not configured.");
  }

  const response = await axios.post(
    OPENROUTER_URL,
    {
      model: MODEL,
      messages: [
        {
          role: "system",
          content:
            "You are a professional image analysis assistant. Describe visible details accurately and do not invent information.",
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Describe this image clearly and explain its visible details.",
            },
            {
              type: "image_url",
              image_url: { url: image },
            },
          ],
        },
      ],
      max_tokens: 1000,
    },
    {
      headers: COMMON_HEADERS,
      timeout: 60000,
    }
  );

  const result = response.data?.choices?.[0]?.message?.content;

  if (typeof result !== "string" || !result.trim()) {
    throw new Error("AI returned an empty image analysis.");
  }

  return {
    text: result.trim(),
    usageMetadata: extractOpenRouterUsage(response.data)
  };
};

const executeWithCredits = async (
  req,
  toolId,
  operation,
  { dynamicPricing = false } = {}
) => {
  if (
    typeof req.reserveUsage !== "function" ||
    typeof req.commitUsage !== "function" ||
    typeof req.refundUsage !== "function"
  ) {
    throw new Error("Credit reservation service is unavailable.");
  }

  let pricing = null;
  let maximum = null;
  let pricingSnapshot = null;

  if (dynamicPricing) {
    if (typeof req.settleUsage !== "function") {
      throw new Error("Credit settlement service is unavailable.");
    }

    pricing = getPricingConfig(MODEL);
    maximum = calculateMaximumReservation({ modelId: MODEL });

    pricingSnapshot = {
      ...pricing,
      reservation: maximum,
    };
  }

  const reservation = await req.reserveUsage(
    toolId,
    dynamicPricing
      ? {
          credits: maximum.maximumCredits,
          pricingSnapshot,
        }
      : {}
  );

  let result;

  try {
    result = await operation();
  } catch (error) {
    try {
      await req.refundUsage(reservation);
    } catch (refundError) {
      console.error("GOOGIZ CREDIT REFUND ERROR:", refundError);
    }
    throw error;
  }

  if (!dynamicPricing) {
    try {
      const committed = await req.commitUsage(
        reservation,
        result?.usageMetadata || {}
      );

      if (committed !== true) {
        const error = new Error("Credit transaction could not be confirmed.");
        error.status = 503;
        error.code = "CREDIT_COMMIT_UNCONFIRMED";
        throw error;
      }
    } catch (error) {
      console.error("GOOGIZ IMAGE CREDIT COMMIT ERROR:", {
        transactionId: reservation.transactionId,
        toolId,
        error: error.message,
      });

      const commitError = new Error(
        "AI usage commit requires reconciliation."
      );
      commitError.status = 503;
      commitError.code = "CREDIT_COMMIT_PENDING";

      throw commitError;
    }

    return result?.text ?? result;
  }

  const usage = result?.usageMetadata || {};

  let calculatedUsage = null;
  let settledCredits = maximum.maximumCredits;
  let pricingLimitExceeded = false;

  if (
    usage.usageAvailable === true &&
    Number.isSafeInteger(usage.promptTokens) &&
    usage.promptTokens >= 0 &&
    Number.isSafeInteger(usage.completionTokens) &&
    usage.completionTokens >= 0 &&
    Number.isSafeInteger(usage.totalTokens) &&
    usage.totalTokens >= 0 &&
    usage.promptTokens + usage.completionTokens === usage.totalTokens
  ) {
    try {
      calculatedUsage = calculateActualUsageCredits({
        modelId: MODEL,
        promptTokens: usage.promptTokens,
        completionTokens: usage.completionTokens,
        providerReportedCost: usage.providerReportedCost,
        providerCostUnit: usage.providerCostUnit || "USD",
      });

      if (calculatedUsage.credits > maximum.maximumCredits) {
        pricingLimitExceeded = true;
      } else {
        settledCredits = calculatedUsage.credits;
      }
    } catch (pricingError) {
      console.error("GOOGIZ USAGE PRICING ERROR:", pricingError.message);
    }
  }

  if (pricingLimitExceeded) {
    console.error("GOOGIZ PRICING LIMIT EXCEEDED:", {
      toolId,
      calculatedCredits: calculatedUsage.credits,
      reservedCredits: maximum.maximumCredits,
      action: "settle_reserved_maximum",
    });

    // Never charge above the reserved amount.
    // Settle the reservation before returning a controlled error.
    settledCredits = maximum.maximumCredits;
  }
  const settlementMetadata = {
    providerId: usage.providerId || "openrouter",
    modelId: usage.modelId || MODEL,
    generationId: usage.generationId || null,

    usageAvailable: calculatedUsage !== null,
    promptTokens: usage.promptTokens,
    completionTokens: usage.completionTokens,
    totalTokens: usage.totalTokens,

    providerReportedCost: usage.providerReportedCost,
    providerCostUnit: usage.providerCostUnit,

    providerCostUsd: calculatedUsage?.providerCostUsd ?? null,
    customerPriceUsd: calculatedUsage?.customerPriceUsd ?? null,

    pricingVersion: pricing.pricingVersion,
    pricingSnapshot,
  };

  let settled;

  try {
    settled = await req.settleUsage(
      reservation,
      settledCredits,
      settlementMetadata
    );
  } catch (error) {
    console.error("GOOGIZ CREDIT SETTLEMENT ERROR:", {
      transactionId: reservation.transactionId,
      toolId,
      settledCredits,
      error: error.message,
    });

    const settlementError = new Error(
      "AI usage settlement requires reconciliation."
    );
    settlementError.status = 503;
    settlementError.code = "CREDIT_SETTLEMENT_PENDING";
    throw settlementError;
  }

  if (settled !== true) {
    const error = new Error("AI credit settlement could not be confirmed.");
    error.status = 503;
    error.code = "CREDIT_SETTLEMENT_PENDING";
    throw error;
  }

  if (pricingLimitExceeded) {
    const pricingError = new Error(
      "Actual AI usage exceeded the reserved credit limit. The reserved maximum was settled."
    );
    pricingError.status = 503;
    pricingError.code = "CREDIT_RESERVATION_LIMIT_EXCEEDED";
    throw pricingError;
  }

  return result?.text ?? result;
};
const sendAIError = (res, error, message) => {
  console.error(
    "GOOGIZ AI Error:",
    error.response?.data || error.message
  );

  if (error.response?.status === 429) {
    return res.status(503).json({
      success: false,
      message: "AI service is busy. Please try again shortly.",
      code: "AI_PROVIDER_BUSY"
    });
  }

  const allowedStatuses = [402, 429, 503];
  const status = allowedStatuses.includes(Number(error.status))
    ? Number(error.status)
    : 502;

  return res.status(status).json({
    success: false,
    message: status === 402
      ? "Insufficient AI credits."
      : status === 429
        ? "Your AI usage limit has been reached."
        : status === 503
          ? "AI usage could not be confirmed. Please try again."
          : message,
    code: error.code || "AI_REQUEST_FAILED"
  });
};

/* ================ IMAGE EXPLAINER ================ */

router.post(
  "/explain-image",
  verifyToken,
  requireEntitlement({ toolId: "ai-image-explainer" }),
  async (req, res) => {
    try {
      const { image } = req.body || {};

      if (
        typeof image !== "string" ||
        !/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(image)
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid JPG, PNG or WEBP image.",
        });
      }

      if (image.length > 12 * 1024 * 1024) {
        return res.status(413).json({
          success: false,
          message: "Image is too large.",
        });
      }

      const result = await executeWithCredits(
        req,
        "ai-image-explainer",
        () => analyzeImage(image),
        { dynamicPricing: true }
      );

      return res.json({
        success: true,
        explanation: result,
      });
    } catch (error) {
      return sendAIError(
        res,
        error,
        "Image analysis failed. Please try again."
      );
    }
  }
);

/* ================ CONTENT WRITER ================ */

router.post(
  "/generate-content",
  verifyToken,
  requireEntitlement({ toolId: "ai-content-writer" }),
  async (req, res) => {
    try {
      const { topic, language } = req.body || {};

      if (
        typeof topic !== "string" ||
        !topic.trim() ||
        topic.length > 10000
      ) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid topic (maximum 10,000 characters).",
        });
      }

      const safeLanguage =
        typeof language === "string"
          ? language.slice(0, 40)
          : "English";

      const result = await executeWithCredits(req, "ai-content-writer", () => generateText({
        systemPrompt:
          "You are a professional SEO content writer. Create original, useful, well-structured content. Avoid keyword stuffing and unsupported claims.",
        userPrompt:
          `Write a high-quality SEO article about: ${topic.trim()}\n` +
          `Language: ${safeLanguage}\n` +
          "Include a suitable title, introduction, clear headings, useful details and conclusion.",
        maxTokens: 1800,
      }), { dynamicPricing: true });

      return res.json({
        success: true,
        content: result,
      });
    } catch (error) {
      return sendAIError(
        res,
        error,
        "Content generation failed. Please try again."
      );
    }
  }
);

/* ================ VIDEO SCRIPT ================ */

router.post(
  "/generate-video-script",
  verifyToken,
  requireEntitlement({ toolId: "ai-video-script" }),
  async (req, res) => {
    try {
      const { topic } = req.body || {};

      if (
        typeof topic !== "string" ||
        !topic.trim() ||
        topic.length > 10000
      ) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid video topic.",
        });
      }

      const result = await executeWithCredits(req, "ai-video-script", () => generateText({
        systemPrompt:
          "You are an expert video scriptwriter for YouTube, TikTok and Instagram Reels.",
        userPrompt:
          `Create an engaging video script about: ${topic.trim()}\n\n` +
          "Include an attention-grabbing Hook, Introduction, Main Body, scene suggestions, transitions, a strong Call to Action and a suggested title. Make it natural and ready to record.",
        maxTokens: 1800,
      }), { dynamicPricing: true });

      return res.json({
        success: true,
        content: result,
      });
    } catch (error) {
      return sendAIError(
        res,
        error,
        "Video script generation failed. Please try again."
      );
    }
  }
);

/* ================ PDF SUMMARIZER ================ */

router.post(
  "/summarize-pdf",
  verifyToken,
  requireEntitlement({ toolId: "ai-pdf-summarizer" }),
  async (req, res) => {
    try {
      const { text } = req.body || {};

      if (typeof text !== "string" || !text.trim()) {
        return res.status(400).json({
          success: false,
          message: "PDF text is required.",
        });
      }

      if (text.length > 50000) {
        return res.status(413).json({
          success: false,
          message: "PDF text is too large. Please use a smaller document.",
        });
      }

      const result = await executeWithCredits(req, "ai-pdf-summarizer", () => generateText({
        systemPrompt:
          "You are an expert document analyst. Produce accurate, structured summaries. Never invent information absent from the document.",
        userPrompt:
          "Summarize this PDF content clearly. Include the main topic, important points, key findings, important names, dates and figures, conclusions and a short final summary.\n\nPDF CONTENT:\n" +
          text.trim(),
        maxTokens: 1800,
      }), { dynamicPricing: true });

      return res.json({
        success: true,
        content: result,
      });
    } catch (error) {
      return sendAIError(
        res,
        error,
        "PDF summarization failed. Please try again."
      );
    }
  }
);

export default router;
