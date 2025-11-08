import { NextRequest, NextResponse } from 'next/server';
import { runIngestionStep } from '@/lib/catalog-ingestion';

/**
 * POST /api/admin/catalog/[id]/process-step
 * Run a specific ingestion step for a document
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { step } = body;

    if (!step || step < 1 || step > 10) {
      return NextResponse.json({ error: 'Invalid step number (1-10)' }, { status: 400 });
    }

    await runIngestionStep(id, step);

    return NextResponse.json({ success: true, message: `Step ${step} completed` });
  } catch (error) {
    console.error('Error running ingestion step:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to run step' },
      { status: 500 }
    );
  }
}

