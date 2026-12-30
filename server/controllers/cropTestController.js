/**
 * cropTestController.js
 *
 * "Test Your Crop": forwards a farmer's leaf image to the Python ML service
 * (ml-service/app.py) and returns its prediction unchanged:
 *   { type, prediction, confidence, all_scores }
 *
 * The ML service URL comes from ML_SERVICE_URL (default http://127.0.0.1:8000).
 * ML_SERVICE_TOKEN is sent as X-ML-Token and must match the ML service's value.
 * 127.0.0.1 rather than "localhost": the Python service binds IPv4 only, and
 * Node may resolve localhost to ::1 first.
 */

const ML_SERVICE_URL = (process.env.ML_SERVICE_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
const ML_SERVICE_TOKEN = (process.env.ML_SERVICE_TOKEN || "").trim();
const ML_TIMEOUT_MS  = 25000; // below the client's 30 s axios timeout

const VALID_TYPES = ["disease", "nutrient"];

exports.predictCrop = async (req, res) => {
  const type = String(req.body?.type || "").trim().toLowerCase();

  if (!VALID_TYPES.includes(type)) {
    return res.status(400).json({ message: 'type must be "disease" or "nutrient"' });
  }
  if (!req.file) {
    return res.status(400).json({ message: "Please upload a leaf image" });
  }

  const form = new FormData();
  form.append("type", type);
  form.append(
    "image",
    new Blob([req.file.buffer], { type: req.file.mimetype }),
    req.file.originalname || "leaf"
  );

  let mlRes;
  try {
    mlRes = await fetch(`${ML_SERVICE_URL}/predict`, {
      method: "POST",
      headers: { "X-ML-Token": ML_SERVICE_TOKEN },
      body: form,
      signal: AbortSignal.timeout(ML_TIMEOUT_MS),
    });
  } catch (err) {
    if (err.name === "TimeoutError" || err.name === "AbortError") {
      return res.status(504).json({ message: "Crop analysis took too long. Please try again." });
    }
    console.error("ML service unreachable:", err.cause?.code || err.message);
    return res.status(503).json({ message: "Crop analysis service is offline. Please try again later." });
  }

  // Our token was rejected. Not the farmer's fault, so never pass this 401 on.
  if (mlRes.status === 401 || mlRes.status === 403) {
    console.error("ML service rejected the request: check ML_SERVICE_TOKEN and Vercel Deployment Protection");
    return res.status(502).json({ message: "Crop analysis failed. Please try again." });
  }

  let body;
  try {
    body = await mlRes.json();
  } catch {
    return res.status(502).json({ message: "Crop analysis service returned an invalid response" });
  }

  if (!mlRes.ok) {
    // 4xx from the ML service = problem with the upload; pass its message on
    if (mlRes.status >= 400 && mlRes.status < 500 && typeof body?.detail === "string") {
      return res.status(mlRes.status).json({ message: body.detail });
    }
    console.error("ML service error:", mlRes.status, body);
    return res.status(502).json({ message: "Crop analysis failed. Please try again." });
  }

  return res.status(200).json(body);
};
