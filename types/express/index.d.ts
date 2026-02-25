import 'express';

declare module 'express-serve-static-core' {
  interface Request {
    file?: Express.Multer.File;
    files?: Express.Multer.File[];
    user?: any,
    rawBody?: any,
    flash: {
      (type: string, message: string): void;
    }
  }

  interface Response {
    locals: {
      getFlash(type: string): string[];
      [key: string]: any;
    }
  }


}