import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// DELETE - Permanently delete a savings entry
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Savings entry ID is required' },
        { status: 400 }
      );
    }

    // Check if savings entry exists
    const existingEntry = await db.savingsEntry.findUnique({
      where: { id },
    });

    if (!existingEntry) {
      return NextResponse.json(
        { success: false, error: 'Savings entry not found' },
        { status: 404 }
      );
    }

    // Delete savings entry permanently
    await db.savingsEntry.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'Savings entry deleted permanently',
      deleted: {
        savingsEntryId: id,
        customerId: existingEntry.customerId,
      },
    });
  } catch (error) {
    console.error('Delete savings entry error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete savings entry' },
      { status: 500 }
    );
  }
}
