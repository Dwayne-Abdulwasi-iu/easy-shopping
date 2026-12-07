import multer from 'multer';
import type { StorageEngine } from 'multer';
import path from 'path';
import fs from 'fs';
import mongoose from 'mongoose';

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../../uploads');
const productUploadsDir = path.join(uploadsDir, 'products');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

if (!fs.existsSync(productUploadsDir)) {
  fs.mkdirSync(productUploadsDir, { recursive: true });
}

const diskStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, productUploadsDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename with timestamp
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

export const getProductImageBucket = () => {
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error('MongoDB must be connected before accessing product images');
  }

  return new mongoose.mongo.GridFSBucket(db, { bucketName: 'productImages' });
};

const storage: StorageEngine = {
  _handleFile(req, file, callback) {
    if (file.fieldname !== 'images') {
      diskStorage._handleFile(req, file, callback);
      return;
    }

    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const filename = file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname);
    let uploadStream;

    try {
      uploadStream = getProductImageBucket().openUploadStream(filename, {
        metadata: { contentType: file.mimetype }
      });
    } catch (error) {
      callback(error instanceof Error ? error : new Error(String(error)));
      return;
    }

    uploadStream.once('error', error => callback(error));
    uploadStream.once('finish', () => {
      callback(null, {
        destination: 'mongodb-gridfs',
        filename,
        path: filename,
        size: uploadStream.length
      });
    });
    file.stream.pipe(uploadStream);
  },
  _removeFile(req, file, callback) {
    if (file.destination !== 'mongodb-gridfs') {
      diskStorage._removeFile(req, file, callback);
      return;
    }

    const bucket = getProductImageBucket();
    void bucket.find({ filename: file.filename }).sort({ uploadDate: -1 }).limit(1).toArray()
      .then(async files => {
        if (files[0]) await bucket.delete(files[0]._id);
      })
      .then(
        () => callback(null),
        error => callback(error instanceof Error ? error : new Error(String(error)))
      );
  }
};

// File filter function
const fileFilter = (req: any, file: any, cb: any) => {
  // Check if file is an image or video
  if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
    // Additional checks for specific formats
    const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const allowedVideoTypes = [
      'video/mp4', 'video/webm', 'video/ogg', 'video/avi', 'video/mov',
      'video/x-msvideo', 'video/quicktime'
    ];
    
    if (allowedImageTypes.includes(file.mimetype) || allowedVideoTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, WebP, GIF images and MP4, WebM, OGG, AVI, MOV videos are allowed.'), false);
    }
  } else {
    cb(new Error('Only image and video files are allowed.'), false);
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
    files: 10 // Maximum 10 files
  }
});

// Middleware for handling multiple files
export const uploadProductMedia = upload.fields([
  { name: 'images', maxCount: 8 },
  { name: 'videos', maxCount: 3 }
]);