const express = require("express");
const multer  = require("multer");
const router  = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const requireRole    = require("../middleware/requireRole");
const { predictCrop } = require("../controllers/cropTestController");

const MAX_UPLOAD_MB = 5;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Image stays in memory; it is only forwarded to the ML service, never stored.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_MB * 1024 * 1024, files: 1 },
  fileFilter(req, file, cb) {
    if (ALLOWED_TYPES.includes(file.mimetype)) return cb(null, true);
    const err = new Error("Only JPEG, PNG or WEBP images are allowed");
    err.status = 415;
    cb(err);
  },
});

// Turn multer errors into clear 4xx responses instead of the global 500
function uploadImage(req, res, next) {
  upload.single("image")(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ message: `Image is larger than ${MAX_UPLOAD_MB} MB` });
    }
    return res.status(err.status || 400).json({ message: err.message });
  });
}

// Farmers only
router.use(authMiddleware, requireRole("farmer"));

// POST /api/crop-test/predict — multipart: image=<file>, type=disease|nutrient
router.post("/predict", uploadImage, predictCrop);

module.exports = router;
