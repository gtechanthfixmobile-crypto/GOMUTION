// functions/schema.js
// Validation schemas and helpers for GOMUTION Pages Functions.

export const ALLOWED_CATEGORIES = Object.freeze([
  "project-idea",
  "build-note",
  "video-demo",
  "circuit-log",
  "hardware-help"
]);

export const ALLOWED_MEDIA_TYPES = Object.freeze([
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/webm"
]);

export const MAX_MEDIA_BYTES = 25 * 1024 * 1024; // 25 MB

export const PostSchema = Object.freeze({
  title: { type: "string", minLength: 3, maxLength: 140, required: true },
  body: { type: "string", minLength: 1, maxLength: 5000, required: true },
  category: { type: "string", enum: ALLOWED_CATEGORIES, required: true },
  author: {
    name: { type: "string", minLength: 1, maxLength: 80, required: true },
    handle: { type: "string", minLength: 2, maxLength: 40, required: false }
  },
  tags: { type: "array", maxItems: 8, itemMaxLength: 24, required: false },
  media: {
    url: { type: "string", maxLength: 2048, required: false },
    mimeType: { type: "string", enum: ALLOWED_MEDIA_TYPES, required: false },
    sizeBytes: { type: "number", min: 0, max: MAX_MEDIA_BYTES, required: false }
  }
});

export const CommentSchema = Object.freeze({
  postId: { type: "string", minLength: 1, maxLength: 120, required: true },
  authorName: { type: "string", minLength: 1, maxLength: 80, required: true },
  text: { type: "string", minLength: 1, maxLength: 1500, required: true }
});

function isSafeUrl(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function validateMedia(media) {
  const errors = [];
  if (media == null) return { valid: true, errors };
  if (typeof media !== "object" || Array.isArray(media)) {
    return { valid: false, errors: ["media must be an object"] };
  }

  if (media.url !== undefined && !isSafeUrl(media.url)) {
    errors.push("media.url must be a valid http(s) URL");
  }
  if (media.mimeType !== undefined && !ALLOWED_MEDIA_TYPES.includes(media.mimeType)) {
    errors.push("media.mimeType is not allowed");
  }
  if (media.sizeBytes !== undefined) {
    if (typeof media.sizeBytes !== "number" || Number.isNaN(media.sizeBytes)) {
      errors.push("media.sizeBytes must be a number");
    } else if (media.sizeBytes < 0 || media.sizeBytes > MAX_MEDIA_BYTES) {
      errors.push(`media.sizeBytes must be between 0 and ${MAX_MEDIA_BYTES}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validatePost(payload) {
  const errors = [];
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { valid: false, errors: ["Payload must be a JSON object"] };
  }

  const title = typeof payload.title === "string" ? payload.title.trim() : "";
  if (title.length < PostSchema.title.minLength || title.length > PostSchema.title.maxLength) {
    errors.push("title must be between 3 and 140 characters");
  }

  const body = typeof payload.body === "string" ? payload.body.trim() : "";
  if (body.length < PostSchema.body.minLength || body.length > PostSchema.body.maxLength) {
    errors.push("body must be between 1 and 5000 characters");
  }

  if (!ALLOWED_CATEGORIES.includes(payload.category)) {
    errors.push("category is invalid");
  }

  const authorName =
    payload.author && typeof payload.author.name === "string"
      ? payload.author.name.trim()
      : "";
  if (!authorName || authorName.length > PostSchema.author.name.maxLength) {
    errors.push("author.name is required");
  }

  if (payload.tags !== undefined) {
    if (!Array.isArray(payload.tags) || payload.tags.length > PostSchema.tags.maxItems) {
      errors.push("tags must be an array of at most 8 items");
    } else if (payload.tags.some((t) => typeof t !== "string" || t.trim().length === 0 || t.length > 24)) {
      errors.push("each tag must be a non-empty string up to 24 characters");
    }
  }

  const mediaCheck = validateMedia(payload.media);
  if (!mediaCheck.valid) {
    errors.push(...mediaCheck.errors);
  }

  return {
    valid: errors.length === 0,
    errors,
    value: {
      title,
      body,
      category: payload.category,
      author: {
        name: authorName,
        handle:
          payload.author && typeof payload.author.handle === "string"
            ? payload.author.handle.trim().replace(/^@+/, "")
            : ""
      },
      tags: Array.isArray(payload.tags)
        ? payload.tags.map((t) => t.trim().toLowerCase())
        : [],
      media: payload.media ?? null
    }
  };
}

export function validateComment(payload) {
  const errors = [];
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { valid: false, errors: ["Payload must be a JSON object"] };
  }

  const postId = typeof payload.postId === "string" ? payload.postId.trim() : "";
  const authorName = typeof payload.authorName === "string" ? payload.authorName.trim() : "";
  const text = typeof payload.text === "string" ? payload.text.trim() : "";

  if (!postId) errors.push("postId is required");
  if (!authorName || authorName.length > 80) errors.push("authorName is required");
  if (!text || text.length > 1500) errors.push("text must be between 1 and 1500 characters");

  return {
    valid: errors.length === 0,
    errors,
    value: { postId, authorName, text }
  };
}
