import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// DELETE - Permanently delete a payment
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Payment ID is required' },
        { status: 400 }
      );
    }

    // Check if payment exists
    const existingPayment = await db.payment.findUnique({
      where: { id },
    });

    if (!existingPayment) {
      return NextResponse.json(
        { success: false, error: 'Payment not found' },
        { status: 404 }
      );
    }

    // Delete payment permanently
    await db.payment.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'Payment deleted permanently',
      deleted: {
        paymentId: id,
        loanId: existingPayment.loanId,
      },
    });
  } catch (error) {
    console.error('Delete payment error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete payment' },
      { status: 500 }
    );
  }
}
