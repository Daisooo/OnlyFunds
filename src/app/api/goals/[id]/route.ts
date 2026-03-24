import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// DELETE - Permanently delete a savings goal
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Savings goal ID is required' },
        { status: 400 }
      );
    }

    // Check if savings goal exists
    const existingGoal = await db.savingsGoal.findUnique({
      where: { id },
    });

    if (!existingGoal) {
      return NextResponse.json(
        { success: false, error: 'Savings goal not found' },
        { status: 404 }
      );
    }

    // Delete savings goal permanently
    await db.savingsGoal.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'Savings goal deleted permanently',
      deleted: {
        savingsGoalId: id,
        customerId: existingGoal.customerId,
      },
    });
  } catch (error) {
    console.error('Delete savings goal error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete savings goal' },
      { status: 500 }
    );
  }
}
