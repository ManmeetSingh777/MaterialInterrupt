import { NextRequest, NextResponse } from 'next/server';
import { publishBook } from '@/lib/catalog-ingestion';

/**
 * POST /api/admin/catalog/[id]/publish
 * Publish a book after QA is complete
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    await publishBook(id);

    return NextResponse.json({ success: true, message: 'Book published' });
  } catch (error) {
    console.error('Error publishing book:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to publish book' },
      { status: 500 }
    );
  }
}

