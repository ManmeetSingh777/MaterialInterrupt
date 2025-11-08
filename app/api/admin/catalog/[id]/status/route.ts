import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/admin/catalog/[id]/status
 * Get processing status and logs for a document
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const doc = await prisma.document.findUnique({
      where: { id },
      include: {
        processingLogs: {
          orderBy: { createdAt: 'desc' },
        },
        chapters: {
          orderBy: { index: 'asc' },
          select: {
            id: true,
            title: true,
            index: true,
            startParaIndex: true,
            endParaIndex: true,
            shortSummary: true,
            summary: true,
            longSummary: true,
            analysisJson: true,
            concepts: true,
          },
        },
        paragraphs: {
          orderBy: { paraIndex: 'asc' },
          select: {
            paraIndex: true,
            text: true,
          },
        },
      },
    });

    if (!doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    // Calculate total cost and time
    const totalCost = doc.processingLogs
      .filter((log) => log.status === 'COMPLETED')
      .reduce((sum, log) => sum + (log.cost || 0), 0);

    const totalDuration = doc.processingLogs
      .filter((log) => log.status === 'COMPLETED')
      .reduce((sum, log) => sum + (log.duration || 0), 0);

    return NextResponse.json({
      document: {
        id: doc.id,
        title: doc.title,
        status: doc.status,
        bookSummary: doc.bookSummary,
        bookAnalysis: doc.bookAnalysis,
        conceptIndex: doc.conceptIndex,
        frontMatter: doc.frontMatter,
        backMatter: doc.backMatter,
        totalCost,
        totalDuration,
      },
      chapters: doc.chapters,
      paragraphs: doc.paragraphs,
      logs: doc.processingLogs,
    });
  } catch (error) {
    console.error('Error fetching document status:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch status' },
      { status: 500 }
    );
  }
}

