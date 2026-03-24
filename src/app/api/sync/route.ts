import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET - Fetch all data for sync
export async function GET() {
  try {
    const [customers, loans, payments, savingsEntries, savingsGoals, settings] = await Promise.all([
      db.customer.findMany({ orderBy: { createdAt: 'desc' } }),
      db.loan.findMany({ orderBy: { createdAt: 'desc' } }),
      db.payment.findMany({ orderBy: { scheduledDate: 'asc' } }),
      db.savingsEntry.findMany({ orderBy: { date: 'desc' } }),
      db.savingsGoal.findMany(),
      db.settings.findUnique({ where: { id: 'app-settings' } }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        customers,
        loans,
        payments,
        savingsEntries,
        savingsGoals,
        settings: settings || { pinEnabled: true, pin: '000000' },
      },
    });
  } catch (error) {
    console.error('Sync fetch error:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch data' }, { status: 500 });
  }
}

// POST - Full data sync (upload all data)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customers, loans, payments, savingsEntries, savingsGoals, settings } = body;

    // Use transaction for atomic update
    await db.$transaction(async (tx) => {
      // Clear existing data
      await tx.payment.deleteMany();
      await tx.savingsEntry.deleteMany();
      await tx.savingsGoal.deleteMany();
      await tx.loan.deleteMany();
      await tx.customer.deleteMany();

      // Insert customers
      if (customers && customers.length > 0) {
        for (const customer of customers) {
          await tx.customer.create({
            data: {
              id: customer.id,
              name: customer.name,
              phone: customer.phone || null,
              email: customer.email || null,
              address: customer.address || null,
              notes: customer.notes || null,
              createdAt: new Date(customer.createdAt),
              updatedAt: new Date(customer.updatedAt),
            },
          });
        }
      }

      // Insert loans
      if (loans && loans.length > 0) {
        for (const loan of loans) {
          await tx.loan.create({
            data: {
              id: loan.id,
              customerId: loan.customerId,
              principalAmount: loan.principalAmount,
              interestMode: loan.interestMode,
              interestRate: loan.interestRate,
              fixedTotalAmount: loan.fixedTotalAmount,
              totalPayable: loan.totalPayable,
              interestAmount: loan.interestAmount,
              durationMonths: loan.durationMonths,
              paymentFrequency: loan.paymentFrequency,
              totalPayments: loan.totalPayments,
              paymentPerSchedule: loan.paymentPerSchedule,
              startDate: loan.startDate,
              endDate: loan.endDate,
              totalPaid: loan.totalPaid,
              remainingBalance: loan.remainingBalance,
              status: loan.status,
              renewedFromLoanId: loan.renewedFromLoanId || null,
              renewedDate: loan.renewedDate || null,
              settledDate: loan.settledDate || null,
              notes: loan.notes || null,
              createdAt: new Date(loan.createdAt),
              updatedAt: new Date(loan.updatedAt),
            },
          });
        }
      }

      // Insert payments
      if (payments && payments.length > 0) {
        for (const payment of payments) {
          await tx.payment.create({
            data: {
              id: payment.id,
              loanId: payment.loanId,
              customerId: payment.customerId,
              amount: payment.amount,
              date: payment.date || null,
              scheduledDate: payment.scheduledDate,
              status: payment.status,
              note: payment.note || null,
              createdAt: new Date(payment.createdAt),
              updatedAt: new Date(payment.updatedAt),
            },
          });
        }
      }

      // Insert savings entries
      if (savingsEntries && savingsEntries.length > 0) {
        for (const entry of savingsEntries) {
          await tx.savingsEntry.create({
            data: {
              id: entry.id,
              customerId: entry.customerId,
              amount: entry.amount,
              date: entry.date,
              note: entry.note || null,
              createdAt: new Date(entry.createdAt),
            },
          });
        }
      }

      // Insert savings goals
      if (savingsGoals && savingsGoals.length > 0) {
        for (const goal of savingsGoals) {
          await tx.savingsGoal.create({
            data: {
              id: goal.id,
              customerId: goal.customerId,
              name: goal.name,
              targetAmount: goal.targetAmount,
              currentAmount: goal.currentAmount,
              deadline: goal.deadline,
              createdAt: new Date(goal.createdAt),
              updatedAt: new Date(goal.updatedAt),
            },
          });
        }
      }

      // Update settings
      if (settings) {
        await tx.settings.upsert({
          where: { id: 'app-settings' },
          update: {
            pinEnabled: settings.pinEnabled,
            pin: settings.pin,
          },
          create: {
            id: 'app-settings',
            pinEnabled: settings.pinEnabled,
            pin: settings.pin,
          },
        });
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Sync upload error:', error);
    return NextResponse.json({ success: false, error: 'Failed to sync data' }, { status: 500 });
  }
}
