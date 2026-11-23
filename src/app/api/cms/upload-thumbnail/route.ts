import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { verifyAdminRequest } from '@/lib/auth';
import { getR2Client } from '@/lib/r2-client';
import { isVercelRuntime } from '@/lib/cms-store';

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB
const MAX_INLINE_DATA_URL_BYTES = 750 * 1024; // 750 KB safe inline fallback
const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
};

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: NextRequest) {
  if (!verifyAdminRequest(req)) {
    return NextResponse.json(
      { success: false, message: 'Unauthorized. Admin authentication required.' },
      { status: 401 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, message: 'No image file provided.' },
        { status: 400 }
      );
    }

    const ext = MIME_TO_EXT[file.type.toLowerCase()];
    if (!ext) {
      return NextResponse.json(
        {
          success: false,
          message: 'Unsupported image format. Please upload JPG, PNG, WebP, or SVG.',
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { success: false, message: 'Image must be 4 MB or smaller.' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const safeName = `thumb-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;

    // 1. Prefer Cloudflare R2 in cloud/production if configured
    const r2 = getR2Client();
    if (r2) {
      const r2Key = `thumbnails/${safeName}`;
      await r2.client.send(
        new PutObjectCommand({
          Bucket: r2.config.bucketName,
          Key: r2Key,
          Body: buffer,
          ContentType: file.type,
        })
      );

      return NextResponse.json({
        success: true,
        url: `/api/video/r2/stream?key=${encodeURIComponent(r2Key)}`,
        key: r2Key,
        size: file.size,
        mimeType: file.type,
      });
    }

    // 2. Local filesystem in non-Vercel local development
    if (!isVercelRuntime()) {
      const targetDir = path.join(process.cwd(), 'public', 'uploads', 'thumbnails');
      try {
        if (!fs.existsSync(targetDir)) {
          fs.mkdirSync(targetDir, { recursive: true });
        }
        fs.writeFileSync(path.join(targetDir, safeName), buffer);

        return NextResponse.json({
          success: true,
          url: `/api/media/thumbnails/${safeName}`,
          size: file.size,
          mimeType: file.type,
        });
      } catch {
        // Fall through to inline base64 check
      }
    }

    // 3. Inline Data URL fallback when on read-only Vercel fs without R2
    if (file.size <= MAX_INLINE_DATA_URL_BYTES) {
      const dataUrl = `data:${file.type};base64,${buffer.toString('base64')}`;
      return NextResponse.json({
        success: true,
        url: dataUrl,
        size: file.size,
        mimeType: file.type,
      });
    }

    return NextResponse.json(
      {
        success: false,
        code: 'READ_ONLY_FS',
        message:
          'On Vercel without Cloudflare R2 configured, uploaded thumbnails must be under 750 KB (or paste an external image URL).',
      },
      { status: 422 }
    );
  } catch (err) {
    console.error('[Thumbnail Upload] Failed:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to process thumbnail upload.' },
      { status: 500 }
    );
  }
}
