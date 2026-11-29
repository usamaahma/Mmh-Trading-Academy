// Sanitises the admin's promotional asset form.
export function cleanAsset(body) {
  return {
    title: String(body.title || "").trim().slice(0, 120),
    type: body.type === "copy" ? "copy" : "banner",
    imageUrl: String(body.imageUrl || "").trim(),
    size: String(body.size || "").trim().slice(0, 40),
    text: String(body.text || "").slice(0, 3000),
    isActive: body.isActive !== false,
  };
}
