// GOOGIZ Scalable Tool Registry V1

const freeTool = (id, name, category) => ({
  id,
  name,
  category,
  tier: "free",
  isAi: false,
  costCredits: 0
});

const aiTool = (
  id,
  name,
  model = "openai/gpt-4o-mini",
  costCredits = 1
) => ({
  id,
  name,
  category: "ai",
  tier: "pro",
  isAi: true,
  costCredits,
  model
});

export const TOOLS_REGISTRY = {

  // AI TOOLS
  "ai-content-writer": aiTool(
    "ai-content-writer", "AI Content Writer"
  ),

  "ai-video-script": aiTool(
    "ai-video-script", "AI Video Script"
  ),

  "ai-image-explainer": aiTool(
    "ai-image-explainer", "AI Image Explainer"
  ),

  "ai-pdf-summarizer": aiTool(
    "ai-pdf-summarizer", "AI PDF Summary"
  ),

  // IMAGE TOOLS
  "compress": freeTool("compress", "Compress Image", "image"),
  "resize": freeTool("resize", "Resize Image", "image"),
  "crop": freeTool("crop", "Crop Image", "image"),
  "convert": freeTool("convert", "Convert Format", "image"),
  "rotate": freeTool("rotate", "Rotate Image", "image"),
  "flip": freeTool("flip", "Flip Image", "image"),
  "watermark": freeTool("watermark", "Add Watermark", "image"),
  "add-text": freeTool("add-text", "Add Text", "image"),
  "blur": freeTool("blur", "Blur Image", "image"),
  "filters": freeTool("filters", "Image Filters", "image"),
  "image-to-pdf": freeTool("image-to-pdf", "Image to PDF", "image"),
  "remove-bg": freeTool("remove-bg", "Remove Background", "image"),
  "heic-to-jpg": freeTool("heic-to-jpg", "HEIC to JPG", "image"),
  "svg-optimizer": freeTool("svg-optimizer", "SVG Optimizer", "image"),
  "image-to-text": freeTool("image-to-text", "Image to Text", "image"),
  "color-palette-generator": freeTool(
    "color-palette-generator", "Color Palette Generator", "image"
  ),

  // PDF TOOLS
  "merge-pdf": freeTool("merge-pdf", "Merge PDF", "pdf"),
  "split-pdf": freeTool("split-pdf", "Split PDF", "pdf"),
  "compress-pdf": freeTool("compress-pdf", "Compress PDF", "pdf"),
  "rotate-pdf": freeTool("rotate-pdf", "Rotate PDF", "pdf"),
  "pdf-to-jpg": freeTool("pdf-to-jpg", "PDF to JPG", "pdf"),
  "jpg-to-pdf": freeTool("jpg-to-pdf", "JPG to PDF", "pdf"),
  "watermark-pdf": freeTool("watermark-pdf", "Add Watermark PDF", "pdf"),
  "protect-pdf": freeTool("protect-pdf", "Protect PDF", "pdf"),
  "add-page-numbers": freeTool("add-page-numbers", "Add Page Numbers", "pdf"),
  "remove-pdf-pages": freeTool("remove-pdf-pages", "Remove PDF Pages", "pdf"),
  "unlock-pdf": freeTool("unlock-pdf", "Unlock PDF", "pdf"),
  "sign-pdf": freeTool("sign-pdf", "Sign PDF", "pdf"),
  "organized-pdf": freeTool("organized-pdf", "Organized PDF", "pdf"),
  "metadata-editor": freeTool("metadata-editor", "Metadata Editor", "pdf")
};

// Backward-compatible lookup.
// Unknown tools are not automatically approved.
export const getToolMeta = (toolId) => {
  const id = String(toolId || "").trim();

  if (Object.prototype.hasOwnProperty.call(TOOLS_REGISTRY, id)) {
    return TOOLS_REGISTRY[id];
  }

  return {
    id,
    name: id,
    tier: "pro",
    category: "unregistered",
    isAi: true,
    costCredits: 1,
    registered: false
  };
};

export const isRegisteredTool = (toolId) =>
  Object.prototype.hasOwnProperty.call(TOOLS_REGISTRY, toolId);

export const getToolsByCategory = (category) =>
  Object.values(TOOLS_REGISTRY).filter(
    (tool) => tool.category === category
  );

export const getAiTools = () =>
  Object.values(TOOLS_REGISTRY).filter(
    (tool) => tool.isAi
  );
