import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// DELETE - Permanently delete a customer and all related data
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Customer ID is required' },
        { status: 400 }
      );
    }

    // Check if customer exists
    const existingCustomer = await db.customer.findUnique({
      where: { id },
      include: {
        loans: true,
        payments: true,
        savingsEntries: true,
        savingsGoals: true,
      },
    });

    if (!existingCustomer) {
      return NextResponse.json(
        { success: false, error: 'Customer not found' },
        { status: 404 }
      );
    }

    // Delete customer (cascade will handle related records)
    await db.customer.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'Customer and all related data deleted permanently',
      deleted: {
        customerId: id,
        loansCount: existingCustomer.loans.length,
        paymentsCount: existingCustomer.payments.length,
        savingsEntriesCount: existingCustomer.savingsEntries.length,
        savingsGoalsCount: existingCustomer.savingsGoals.length,
      },
    });
  } catch (error) {
    console.error('Delete customer error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete customer' },
      { status: 500 }
    );
  }
}
