import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

export interface UploadedImage {
  buffer: Buffer;
  size: number;
}

const maxBytes = 5 * 1024 * 1024;

export function uploadsDirectory() {
  return resolve(process.env.UPLOAD_DIR || join(process.cwd(), 'uploads'));
}

@Injectable()
export class UploadsService {
  async saveImage(file?: UploadedImage, requestOrigin?: string) {
    if (!file?.buffer?.length) throw new BadRequestException('Choose an image to upload');
    if (file.size > maxBytes) throw new BadRequestException('Images must be 5 MB or smaller');

    const header = file.buffer.subarray(0, 12);
    let extension: 'jpg' | 'png' | 'webp';
    if (header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) extension = 'jpg';
    else if (header.length >= 8 && header.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) extension = 'png';
    else if (header.length >= 12 && header.toString('ascii', 0, 4) === 'RIFF' && header.toString('ascii', 8, 12) === 'WEBP') extension = 'webp';
    else throw new BadRequestException('Use a JPEG, PNG, or WebP image');

    const filename = `${randomUUID()}.${extension}`;
    const directory = uploadsDirectory();
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, filename), file.buffer, { flag: 'wx', mode: 0o644 });

    const baseUrl = (process.env.API_PUBLIC_URL || requestOrigin || `http://localhost:${process.env.PORT || 3000}`).replace(/\/+$/, '');
    return { url: `${baseUrl}/uploads/${filename}`, filename, size: file.size };
  }
}
