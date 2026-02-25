import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import express from 'express';

// Ensure directory exists and create if not
async function ensureDirectory(dirPath: string): Promise<void> {
  try {
    if (!existsSync(dirPath)) {
      await fs.mkdir(dirPath, { recursive: true, mode: 0o755 });
    }
    await fs.chmod(dirPath, 0o755);
  } catch (error) {
    console.error(`Error creating directory ${dirPath}:`, error);
    throw error;
  }
}

// Delete file utility
async function unlinkFile(filename: string): Promise<boolean> {
  const filePath = path.join(process.cwd(), 'public', 'uploads', filename);
  try {
    if (existsSync(filePath)) {
      await fs.unlink(filePath);
      return true;
    }
    return false;
  } catch (error) {
    console.error(`Error deleting file ${filePath}:`, error);
    throw error;
  }
}

const storage = multer.diskStorage({
  destination: async function (req: express.Request, file: Express.Multer.File, cb: (error: Error | null, destination: string) => void) {
    try {
      const uploadPath = path.join(process.cwd(), 'public', 'uploads');
      await ensureDirectory(uploadPath);
      cb(null, uploadPath);
    } catch (error) {
      cb(error as Error, '');
    }
  },
  filename: function (req: express.Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  storage: storage
});

const handleFileUpload = (req: express.Request): string | null => {
  if (req.file) {
    return req.file.filename;
  }
  return null;
}

// Export upload and utility functions
export default upload;
export { unlinkFile, handleFileUpload, ensureDirectory };