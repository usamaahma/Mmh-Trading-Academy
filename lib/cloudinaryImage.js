// Ask Cloudinary for a resized, auto-format (WebP/AVIF), auto-quality copy of an uploaded image.
// Turns multi-MB screenshots into ~50-150 KB thumbnails. Non-Cloudinary URLs are returned unchanged.
export function cldImage(url, width = 800) {
  if (typeof url !== "string" || !url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url;
  // Already transformed (e.g. ".../upload/f_auto,...")? Leave it alone.
  if (/\/upload\/[a-z]_[^/]*\//.test(url)) return url;
  return url.replace("/upload/", `/upload/f_auto,q_auto,c_limit,w_${width}/`);
}
