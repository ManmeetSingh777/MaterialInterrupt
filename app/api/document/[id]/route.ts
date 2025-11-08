import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const document = await prisma.document.findUnique({
      where: { id },
      include: {
        paragraphs: {
          orderBy: { paraIndex: 'asc' },
          select: {
            id: true,
            paraIndex: true,
            text: true,
            chapterId: true,
          },
        },
        chapters: {
          orderBy: { startParaIndex: 'asc' },
          select: {
            id: true,
            title: true,
            index: true,
            startParaIndex: true,
            endParaIndex: true,
            summary: true,
          },
        },
      },
    });
    
    if (!document) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }
    
    return NextResponse.json({
      id: document.id,
      title: document.title,
      paragraphs: document.paragraphs,
      chapters: document.chapters,
    });
  } catch (error) {
    console.error('Document fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch document' },
      { status: 500 }
    );
  }
}

