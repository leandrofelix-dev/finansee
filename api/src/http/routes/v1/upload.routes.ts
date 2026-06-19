import { mkdir, writeFile } from "fs/promises";
import { join } from "path";
import { Router } from "express";
import multer from "multer";
import { apiPath } from "../../hateoas/resources.js";
import { link, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { asyncHandler } from "../../utils/helpers.js";

const upload = multer({ storage: multer.memoryStorage() });

export const uploadRouter = Router();

uploadRouter.post(
  "/",
  requireAuth,
  upload.single("file"),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new AppError(400, "Nenhum arquivo enviado");
    }

    const uploadDir = join(process.cwd(), "uploads");
    await mkdir(uploadDir, { recursive: true });

    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const filename = `${uniqueSuffix}-${req.file.originalname.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
    await writeFile(join(uploadDir, filename), req.file.buffer);

    const fileUrl = `/uploads/${filename}`;
    res.json(
      resourceResponse(
        { url: fileUrl },
        {
          self: link(apiPath("/upload"), "POST"),
          file: link(fileUrl),
        }
      )
    );
  })
);
