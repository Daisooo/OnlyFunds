// Types for Ipon & Lending Tracker with Customer Management

export type PaymentFrequency = 'daily' | 'weekly' | 'monthly';

export type InterestMode = 'percentage' | 'fixed';

export type PaymentStatus = 'paid' | 'missed' | 'pending';

// ============ CUSTOMER ============
export interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ============ LOAN ============
export interface Loan {
  id: string;
  customerId: string;
  principalAmount: number;
  interestMode: InterestMode;
  interestRate: number; // percentage or 0 for fixed mode
  fixedTotalAmount: number; // total amount to pay in fixed mode
  totalPayable: number;
  interestAmount: number;
  durationMonths: number;
  paymentFrequency: PaymentFrequency;
  totalPayments: number;
  paymentPerSchedule: number;
  startDate: string; // ISO date string
  endDate: string; // ISO date string
  totalPaid: number;
  remainingBalance: number;
  status: 'active' | 'completed' | 'defaulted' | 'settled' | 'renewed';
  renewedFromLoanId?: string; // If this is a renewal, reference to original loan
  renewedDate?: string; // Date when loan was renewed
  settledDate?: string; // Date when loan was marked as settled
  notes?: string; // Additional notes for settled/renewed loans
  createdAt: string;
  updatedAt: string;
}

// ============ PAYMENT ============
export interface Payment {
  id: string;
  loanId: string;
  customerId: string;
  amount: number;
  date: string; // ISO date string - when actually paid
  scheduledDate: string; // ISO date string
  status: PaymentStatus;
  note: string;
  createdAt: string;
  updatedAt: string;
}

// ============ SAVINGS ============
export interface SavingsEntry {
  id: string;
  customerId: string;
  amount: number;
  date: string; // ISO date string
  note: string;
  createdAt: string;
}

export interface SavingsGoal {
  id: string;
  customerId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string; // ISO date string
  createdAt: string;
  updatedAt: string;
}

// ============ APP DATA ============
export interface AppData {
  customers: Customer[];
  loans: Loan[];
  payments: Payment[];
  savingsEntries: SavingsEntry[];
  savingsGoals: SavingsGoal[];
}

// ============ HELPER FUNCTIONS ============
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(dateString: string): string {
  return new Date(dateString).toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function calculateLoanDetails(
  principalAmount: number,
  interestMode: InterestMode,
  interestRate: number,
  fixedTotalAmount: number,
  durationMonths: number,
  paymentFrequency: PaymentFrequency,
  startDate: string
): Omit<Loan, 'id' | 'customerId' | 'totalPaid' | 'remainingBalance' | 'status' | 'createdAt' | 'updatedAt'> {
  
  let totalPayable: number;
  let interestAmount: number;

  if (interestMode === 'percentage') {
    interestAmount = principalAmount * (interestRate / 100);
    totalPayable = principalAmount + interestAmount;
  } else {
    totalPayable = fixedTotalAmount;
    interestAmount = fixedTotalAmount - principalAmount;
  }

  // Calculate total payments based on frequency
  let totalPayments: number;
  switch (paymentFrequency) {
    case 'daily':
      totalPayments = durationMonths * 30;
      break;
    case 'weekly':
      totalPayments = durationMonths * 4;
      break;
    case 'monthly':
      totalPayments = durationMonths;
      break;
  }

  const paymentPerSchedule = Math.ceil(totalPayable / totalPayments);

  // Calculate end date
  const start = new Date(startDate);
  const end = new Date(start);
  end.setMonth(end.getMonth() + durationMonths);

  return {
    principalAmount,
    interestMode,
    interestRate,
    fixedTotalAmount,
    totalPayable,
    interestAmount,
    durationMonths,
    paymentFrequency,
    totalPayments,
    paymentPerSchedule,
    startDate,
    endDate: end.toISOString(),
  };
}

export function generateScheduledPayments(loan: Loan, customerId: string): Omit<Payment, 'id' | 'createdAt' | 'updatedAt'>[] {
  const payments: Omit<Payment, 'id' | 'createdAt' | 'updatedAt'>[] = [];
  const startDate = new Date(loan.startDate);
  
  for (let i = 0; i < loan.totalPayments; i++) {
    const scheduledDate = new Date(startDate);
    
    // Payments start the day AFTER the loan date
    switch (loan.paymentFrequency) {
      case 'daily':
        // First payment is tomorrow (startDate + 1), then each subsequent day
        scheduledDate.setDate(scheduledDate.getDate() + (i + 1));
        break;
      case 'weekly':
        // First payment is 1 week after loan date, then each subsequent week
        scheduledDate.setDate(scheduledDate.getDate() + ((i + 1) * 7));
        break;
      case 'monthly':
        // First payment is 1 month after loan date, then each subsequent month
        scheduledDate.setMonth(scheduledDate.getMonth() + (i + 1));
        break;
    }

    // Check if this is the last payment (may need adjustment for remaining balance)
    const isLastPayment = i === loan.totalPayments - 1;
    const amount = isLastPayment 
      ? loan.totalPayable - (loan.paymentPerSchedule * (loan.totalPayments - 1))
      : loan.paymentPerSchedule;

    payments.push({
      loanId: loan.id,
      customerId,
      amount: amount,
      date: '',
      scheduledDate: scheduledDate.toISOString(),
      status: 'pending',
      note: '',
    });
  }

  return payments;
}
