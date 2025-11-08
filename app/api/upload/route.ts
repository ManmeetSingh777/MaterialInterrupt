import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { prisma } from '@/lib/prisma';

const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';

async function ensureUploadDir() {
  if (!existsSync(UPLOAD_DIR)) {
    await mkdir(UPLOAD_DIR, { recursive: true });
    console.log(`Created upload directory: ${UPLOAD_DIR}`);
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureUploadDir();
    
    // Parse multipart form data
    const formData = await req.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }
    
    // Validate file type
    const allowedTypes = [
      'application/pdf',
      'application/epub+zip', // Standard EPUB mime type
      'application/x-epub+zip', // Alternative EPUB mime type
    ];
    
    if (!allowedTypes.includes(file.type) && !file.name.toLowerCase().endsWith('.epub')) {
      return NextResponse.json(
        { error: 'Only PDF and EPUB files are allowed' },
        { status: 400 }
      );
    }
    
    // Validate file size (50MB max)
    const maxSize = 50 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json({ error: 'File too large (max 50MB)' }, { status: 400 });
    }
    
    // Get file extension
    const fileExt = file.name.toLowerCase().endsWith('.epub') ? '.epub' : '.pdf';
    
    // Create document record FIRST to get the ID
    const doc = await prisma.document.create({
      data: {
        title: file.name.replace(fileExt, ''),
        originalName: file.name,
        filePath: '', // Will update after saving file
      },
    });
    
    // Save file to disk using the document ID as filename
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const filename = `${doc.id}${fileExt}`;
    const fullPath = path.join(UPLOAD_DIR, filename);
    
    console.log(`Saving uploaded file to: ${fullPath}`);
    await writeFile(fullPath, buffer);
    console.log(`File saved successfully: ${filename} (${buffer.length} bytes)`);
    
    // Update document with the file path
    await prisma.document.update({
      where: { id: doc.id },
      data: { filePath: filename },
    });
    
    // For catalog system, don't run ingestion automatically
    // Admin will trigger it manually via the admin UI
    console.log(`✅ Document uploaded: ${doc.id} - ${doc.title}`);
    
    return NextResponse.json({ documentId: doc.id });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Upload failed' },
      { status: 500 }
    );
  }
}

