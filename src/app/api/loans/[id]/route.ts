import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// DELETE - Permanently delete a loan and all related payments
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Loan ID is required' },
        { status: 400 }
      );
    }

    // Check if loan exists
    const existingLoan = await db.loan.findUnique({
      where: { id },
      include: {
        payments: true,
      },
    });

    if (!existingLoan) {
      return NextResponse.json(
        { success: false, error: 'Loan not found' },
        { status: 404 }
      );
    }

    // Delete loan (cascade will handle payments)
    await db.loan.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'Loan and all related payments deleted permanently',
      deleted: {
        loanId: id,
        paymentsCount: existingLoan.payments.length,
      },
    });
  } catch (error) {
    console.error('Delete loan error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete loan' },
      { status: 500 }
    );
  }
}
