import multer from "multer";
import path from "node:path";
import fs from "node:fs/promises";
import ImageKit from "imagekit";

// Initialize ImageKit
const imagekit = new ImageKit({
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY as string,
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY as string,
    urlEndpoint: process.env.URL_ENDPOINT as string,
});

// Multer storage config
const storage = multer.diskStorage({
    destination: async function (req, file, cb) {
        try {
            const tmpPath = path.join(process.cwd(), "tmp");
            await fs.mkdir(tmpPath, { recursive: true, mode: 0o755 });
            cb(null, tmpPath);
        } catch (err) {
            cb(err as Error, "");
        }
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + "-" + file.originalname.replace(/\s+/g, "_"));
    },
});

// Multer middleware
export const upload = multer({
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    storage,
});

// Crop data type
export interface CropData {
    x: number;
    y: number;
    width: number;
    height: number;
}

/**
 * Upload image to ImageKit with optional cropping
 * @param localPath path to local file
 * @param fileName filename to save in ImageKit
 * @param cropData optional crop region
 * @returns ImageKit file URL
 */
export async function uploadToImageKit(
    localPath: string,
    fileName: string,
    cropData?: CropData
): Promise<string> {
    let fileBuffer = await fs.readFile(localPath);

    if (cropData) {
        const sharp = await import("sharp");
        fileBuffer = await sharp.default(fileBuffer)
            .extract({
                left: cropData.x,
                top: cropData.y,
                width: cropData.width,
                height: cropData.height,
            })
            .toBuffer();
    }

    const result = await imagekit.upload({
        file: fileBuffer, // buffer
        fileName,
        folder: "featured-comparisons",
    });

    // Safely remove temp file
    try {
        await fs.unlink(localPath);
    } catch (err) {
        console.warn("Temp file already removed:", localPath);
    }

    return result.url;
}

export default {
    upload,
    uploadToImageKit,
};
