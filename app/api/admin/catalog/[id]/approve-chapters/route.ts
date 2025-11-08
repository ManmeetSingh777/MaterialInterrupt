import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { runStep3ApproveChapters } from '@/lib/catalog-ingestion';

/**
 * PUT /api/admin/catalog/[id]/approve-chapters
 * Admin approves (or edits) chapters before continuing
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { chapters } = body; // Array of { id, title, startParaIndex, endParaIndex }

    if (chapters && Array.isArray(chapters)) {
      // Update chapters with admin edits
      for (const chapter of chapters) {
        await prisma.chapter.update({
          where: { id: chapter.id },
          data: {
            title: chapter.title,
            startParaIndex: chapter.startParaIndex,
            endParaIndex: chapter.endParaIndex,
          },
        });
      }
    }

    // Mark as approved
    await runStep3ApproveChapters(id);

    return NextResponse.json({ success: true, message: 'Chapters approved' });
  } catch (error) {
    console.error('Error approving chapters:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to approve chapters' },
      { status: 500 }
    );
  }
}

