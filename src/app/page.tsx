'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useTheme } from 'next-themes';
import { useSyncedStorage } from '@/hooks/useSyncedStorage';
import {
  Customer,
  Loan,
  Payment,
  SavingsEntry,
  SavingsGoal,
  PaymentFrequency,
  InterestMode,
  generateId,
  formatCurrency,
  formatDate,
  formatDateTime,
  calculateLoanDetails,
  generateScheduledPayments,
} from '@/types';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Users,
  User,
  Wallet,
  TrendingUp,
  Calendar as CalendarIcon,
  PiggyBank,
  Plus,
  Trash2,
  ArrowLeft,
  Download,
  CheckCircle,
  XCircle,
  Clock,
  ChevronLeft,
  ChevronRight,
  Search,
  Phone,
  Mail,
  MapPin,
  Calculator,
  Edit,
  RefreshCw,
  Settings,
  Lock,
  DollarSign,
  ArrowUpRight,
  PieChart,
  Sun,
  Moon,
  Pencil,
  RotateCcw,
} from 'lucide-react';

import { jsPDF } from 'jspdf';
import { SyncIndicator } from '@/components/SyncIndicator';

// ============ CUSTOMER FORM ============
interface CustomerFormProps {
  onSubmit: (customer: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onCancel: () => void;
  initialData?: Customer;
}

function CustomerForm({ onSubmit, onCancel, initialData }: CustomerFormProps) {
  const [name, setName] = useState(initialData?.name || '');
  const [phone, setPhone] = useState(initialData?.phone || '');
  const [email, setEmail] = useState(initialData?.email || '');
  const [address, setAddress] = useState(initialData?.address || '');
  const [notes, setNotes] = useState(initialData?.notes || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    
    onSubmit({
      name: name.trim(),
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      address: address.trim() || undefined,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="customerName">Name *</Label>
        <Input
          id="customerName"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter customer name"
          required
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="customerPhone">Phone</Label>
          <Input
            id="customerPhone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g., 09123456789"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="customerEmail">Email</Label>
          <Input
            id="customerEmail"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="e.g., email@example.com"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="customerAddress">Address</Label>
        <Input
          id="customerAddress"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Enter address"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="customerNotes">Notes</Label>
        <Textarea
          id="customerNotes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Additional notes..."
          rows={3}
        />
      </div>
      <div className="flex gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
          Cancel
        </Button>
        <Button type="submit" className="flex-1">
          {initialData ? 'Update Customer' : 'Create Customer'}
        </Button>
      </div>
    </form>
  );
}

// ============ LOAN FORM ============
interface LoanFormProps {
  onSubmit: (loan: Omit<Loan, 'id' | 'customerId' | 'totalPaid' | 'remainingBalance' | 'status' | 'createdAt' | 'updatedAt'>) => void;
  onCancel: () => void;
}

function LoanForm({ onSubmit, onCancel }: LoanFormProps) {
  const [principalAmount, setPrincipalAmount] = useState('');
  const [interestMode, setInterestMode] = useState<InterestMode>('percentage');
  const [interestRate, setInterestRate] = useState('');
  const [fixedTotalAmount, setFixedTotalAmount] = useState('');
  const [durationMonths, setDurationMonths] = useState('1');
  const [paymentFrequency, setPaymentFrequency] = useState<PaymentFrequency>('daily');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);

  const preview = useMemo(() => {
    const principal = parseFloat(principalAmount) || 0;
    const rate = parseFloat(interestRate) || 0;
    const fixed = parseFloat(fixedTotalAmount) || 0;
    const duration = parseInt(durationMonths) || 1;

    if (principal <= 0) return null;

    return calculateLoanDetails(
      principal,
      interestMode,
      rate,
      fixed,
      duration,
      paymentFrequency,
      startDate
    );
  }, [principalAmount, interestMode, interestRate, fixedTotalAmount, durationMonths, paymentFrequency, startDate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!preview) return;

    onSubmit({
      principalAmount: parseFloat(principalAmount),
      interestMode,
      interestRate: parseFloat(interestRate) || 0,
      fixedTotalAmount: parseFloat(fixedTotalAmount) || 0,
      ...preview,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="principalAmount">Loan Amount (₱)</Label>
        <Input
          id="principalAmount"
          type="number"
          value={principalAmount}
          onChange={(e) => setPrincipalAmount(e.target.value)}
          placeholder="e.g., 5000"
          required
          min="1"
        />
      </div>

      <div className="space-y-3">
        <Label>Interest Mode</Label>
        <div className="flex items-center space-x-2">
          <Switch
            checked={interestMode === 'fixed'}
            onCheckedChange={(checked) => setInterestMode(checked ? 'fixed' : 'percentage')}
          />
          <span className="text-sm">{interestMode === 'percentage' ? 'Percentage Mode' : 'Fixed Total Mode'}</span>
        </div>
      </div>

      {interestMode === 'percentage' ? (
        <div className="space-y-2">
          <Label htmlFor="interestRate">Interest Rate (%)</Label>
          <Input
            id="interestRate"
            type="number"
            value={interestRate}
            onChange={(e) => setInterestRate(e.target.value)}
            placeholder="e.g., 20"
            min="0"
            step="0.1"
          />
        </div>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="fixedTotalAmount">Total Amount to Pay (₱)</Label>
          <Input
            id="fixedTotalAmount"
            type="number"
            value={fixedTotalAmount}
            onChange={(e) => setFixedTotalAmount(e.target.value)}
            placeholder="e.g., 6000"
            min="0"
          />
          {parseFloat(principalAmount) > 0 && parseFloat(fixedTotalAmount) > parseFloat(principalAmount) && (
            <p className="text-sm text-muted-foreground">
              Interest: {formatCurrency(parseFloat(fixedTotalAmount) - parseFloat(principalAmount))}
              ({(((parseFloat(fixedTotalAmount) / parseFloat(principalAmount)) - 1) * 100).toFixed(1)}%)
            </p>
          )}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="durationMonths">Duration (Months)</Label>
        <Select value={durationMonths} onValueChange={setDurationMonths}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">1 Month</SelectItem>
            <SelectItem value="2">2 Months</SelectItem>
            <SelectItem value="3">3 Months</SelectItem>
            <SelectItem value="6">6 Months</SelectItem>
            <SelectItem value="12">12 Months</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="paymentFrequency">Payment Frequency</Label>
        <Select value={paymentFrequency} onValueChange={(v) => setPaymentFrequency(v as PaymentFrequency)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="daily">Daily</SelectItem>
            <SelectItem value="weekly">Weekly</SelectItem>
            <SelectItem value="monthly">Monthly</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="startDate">Start Date</Label>
        <Input
          id="startDate"
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />
      </div>

      {preview && (
        <Card className="bg-muted/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Loan Preview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Principal:</span>
              <span className="font-medium">{formatCurrency(preview.principalAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Interest:</span>
              <span className="font-medium text-red-500">{formatCurrency(preview.interestAmount)}</span>
            </div>
            <Separator />
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total Payable:</span>
              <span className="font-bold">{formatCurrency(preview.totalPayable)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total Payments:</span>
              <span className="font-medium">{preview.totalPayments}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Payment per {paymentFrequency}:</span>
              <span className="font-medium text-green-600">{formatCurrency(preview.paymentPerSchedule)}</span>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
          Cancel
        </Button>
        <Button type="submit" className="flex-1" disabled={!preview}>
          Create Loan
        </Button>
      </div>
    </form>
  );
}

// ============ PAYMENT CALENDAR ============
interface PaymentCalendarProps {
  loan: Loan;
  payments: Payment[];
  onPaymentUpdate: (payment: Payment) => void;
}

function PaymentCalendar({ loan, payments, onPaymentUpdate }: PaymentCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editAmount, setEditAmount] = useState('');
  const [editNote, setEditNote] = useState('');

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    const days: { date: Date; payment?: Payment; isCurrentMonth: boolean }[] = [];
    
    const startPadding = firstDay.getDay();
    for (let i = startPadding - 1; i >= 0; i--) {
      const date = new Date(year, month, -i);
      days.push({ date, isCurrentMonth: false });
    }
    
    for (let i = 1; i <= lastDay.getDate(); i++) {
      const date = new Date(year, month, i);
      // Use local date string to avoid timezone issues
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      const payment = payments.find(p => {
        // Parse scheduled date and compare using local date string
        const scheduledDate = new Date(p.scheduledDate);
        const scheduledStr = `${scheduledDate.getFullYear()}-${String(scheduledDate.getMonth() + 1).padStart(2, '0')}-${String(scheduledDate.getDate()).padStart(2, '0')}`;
        return scheduledStr === dateStr;
      });
      days.push({ date, payment, isCurrentMonth: true });
    }
    
    const endPadding = 42 - days.length;
    for (let i = 1; i <= endPadding; i++) {
      const date = new Date(year, month + 1, i);
      days.push({ date, isCurrentMonth: false });
    }
    
    return days;
  }, [currentMonth, payments]);

  const handleDayClick = (payment?: Payment) => {
    if (!payment) return;
    setSelectedPayment(payment);
    setEditAmount(payment.amount.toString());
    setEditNote(payment.note);
    setEditDialogOpen(true);
  };

  const handleSavePayment = () => {
    if (!selectedPayment) return;
    
    const updatedPayment: Payment = {
      ...selectedPayment,
      amount: parseFloat(editAmount) || selectedPayment.amount,
      note: editNote,
      status: 'paid',
      date: selectedPayment.date || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    onPaymentUpdate(updatedPayment);
    setEditDialogOpen(false);
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentMonth(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(newDate.getMonth() + (direction === 'next' ? 1 : -1));
      return newDate;
    });
  };

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="outline" size="icon" onClick={() => navigateMonth('prev')}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <h3 className="text-lg font-semibold">
          {currentMonth.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' })}
        </h3>
        <Button variant="outline" size="icon" onClick={() => navigateMonth('next')}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {weekDays.map(day => (
          <div key={day} className="text-center text-sm font-medium text-muted-foreground py-2">
            {day}
          </div>
        ))}
        {calendarDays.map((day, index) => {
          const isToday = day.date.toDateString() === new Date().toDateString();
          const isPast = day.date < new Date() && !isToday;
          
          let statusColor = '';
          let statusIcon = null;
          
          if (day.payment) {
            if (day.payment.status === 'paid') {
              statusColor = 'bg-green-100 dark:bg-green-900/30 border-green-300 dark:border-green-700';
              statusIcon = <CheckCircle className="h-3 w-3 text-green-600" />;
            } else if (day.payment.status === 'missed' || (isPast && day.payment.status === 'pending')) {
              statusColor = 'bg-red-100 dark:bg-red-900/30 border-red-300 dark:border-red-700';
              statusIcon = <XCircle className="h-3 w-3 text-red-600" />;
            } else {
              statusColor = 'bg-yellow-100 dark:bg-yellow-900/30 border-yellow-300 dark:border-yellow-700';
              statusIcon = <Clock className="h-3 w-3 text-yellow-600" />;
            }
          }

          return (
            <div
              key={index}
              className={`
                aspect-square p-1 border rounded-md flex flex-col items-center justify-center
                ${!day.isCurrentMonth ? 'opacity-30' : ''}
                ${isToday ? 'ring-2 ring-primary' : ''}
                ${day.payment ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}
                ${statusColor}
              `}
              onClick={() => handleDayClick(day.payment)}
            >
              <span className={`text-sm ${isToday ? 'font-bold' : ''}`}>
                {day.date.getDate()}
              </span>
              {statusIcon}
              {day.payment && (
                <span className="text-xs text-muted-foreground truncate w-full text-center">
                  {formatCurrency(day.payment.amount).replace('₱', '')}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Payment Details</DialogTitle>
            <DialogDescription>
              {selectedPayment && formatDate(selectedPayment.scheduledDate)}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="paymentAmount">Amount</Label>
              <Input
                id="paymentAmount"
                type="number"
                value={editAmount}
                onChange={(e) => setEditAmount(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="paymentNote">Note</Label>
              <Textarea
                id="paymentNote"
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                placeholder="Add a note..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSavePayment}>
              {selectedPayment?.status === 'paid' ? 'Update Payment' : 'Mark as Paid'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============ RENEW LOAN FORM ============
interface RenewLoanFormProps {
  originalLoan: Loan;
  onRenew: (originalLoanId: string, newLoanData: Omit<Loan, 'id' | 'customerId' | 'totalPaid' | 'remainingBalance' | 'status' | 'createdAt' | 'updatedAt' | 'renewedFromLoanId'>) => void;
  onCancel: () => void;
  onSuccess: () => void;
}

function RenewLoanForm({ originalLoan, onRenew, onCancel, onSuccess }: RenewLoanFormProps) {
  const [principalAmount, setPrincipalAmount] = useState(originalLoan.remainingBalance.toString());
  const [interestRate, setInterestRate] = useState((originalLoan.interestRate || 20).toString());
  const [durationMonths, setDurationMonths] = useState('1');
  const [paymentFrequency, setPaymentFrequency] = useState<PaymentFrequency>(originalLoan.paymentFrequency);

  // Calculate preview in real-time
  const preview = useMemo(() => {
    const principal = parseFloat(principalAmount) || 0;
    const rate = parseFloat(interestRate) || 0;
    const duration = parseInt(durationMonths) || 1;

    if (principal <= 0) return null;

    return calculateLoanDetails(
      principal,
      'percentage',
      rate,
      0,
      duration,
      paymentFrequency,
      new Date().toISOString().split('T')[0]
    );
  }, [principalAmount, interestRate, durationMonths, paymentFrequency]);

  const handleSubmit = () => {
    if (!preview || parseFloat(principalAmount) <= 0) return;

    onRenew(originalLoan.id, preview);
    onSuccess();
  };

  return (
    <div className="space-y-4">
      {/* Original Loan Summary */}
      <div className="p-4 bg-purple-50 dark:bg-purple-950/30 rounded-lg space-y-2">
        <p className="text-sm font-medium text-purple-700 dark:text-purple-400 flex items-center gap-2">
          <Wallet className="h-4 w-4" />
          Original Loan Summary
        </p>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Principal:</span>
            <span className="font-medium">{formatCurrency(originalLoan.principalAmount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Total Payable:</span>
            <span className="font-medium">{formatCurrency(originalLoan.totalPayable)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Total Paid:</span>
            <span className="font-medium text-green-600">{formatCurrency(originalLoan.totalPaid)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Remaining:</span>
            <span className="font-bold text-amber-500">{formatCurrency(originalLoan.remainingBalance)}</span>
          </div>
        </div>
        <div className="pt-2 border-t border-purple-200 dark:border-purple-800">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Progress:</span>
            <span className="font-medium">{((originalLoan.totalPaid / originalLoan.totalPayable) * 100).toFixed(1)}%</span>
          </div>
          <Progress value={(originalLoan.totalPaid / originalLoan.totalPayable) * 100} className="h-2 mt-1" />
        </div>
      </div>

      {/* New Loan Settings */}
      <div className="space-y-4">
        <p className="text-sm font-medium text-muted-foreground">New Loan Settings:</p>
        
        <div className="space-y-2">
          <Label htmlFor="renewPrincipal">New Principal Amount (₱)</Label>
          <Input
            id="renewPrincipal"
            type="number"
            value={principalAmount}
            onChange={(e) => setPrincipalAmount(e.target.value)}
            placeholder="e.g., 5000"
          />
          <p className="text-xs text-muted-foreground">
            Default is the remaining balance from the original loan
          </p>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="renewInterest">Interest Rate (%)</Label>
          <Input
            id="renewInterest"
            type="number"
            value={interestRate}
            onChange={(e) => setInterestRate(e.target.value)}
            placeholder="e.g., 20"
            min="0"
            step="0.1"
          />
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="renewDuration">Duration</Label>
            <Select value={durationMonths} onValueChange={setDurationMonths}>
              <SelectTrigger id="renewDuration">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">1 Month</SelectItem>
                <SelectItem value="2">2 Months</SelectItem>
                <SelectItem value="3">3 Months</SelectItem>
                <SelectItem value="6">6 Months</SelectItem>
                <SelectItem value="12">12 Months</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="renewFrequency">Payment Frequency</Label>
            <Select value={paymentFrequency} onValueChange={(v) => setPaymentFrequency(v as PaymentFrequency)}>
              <SelectTrigger id="renewFrequency">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="daily">Daily</SelectItem>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* New Loan Preview */}
      {preview && (
        <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-violet-50 dark:border-purple-900 dark:from-purple-950/50 dark:to-violet-950/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2 text-purple-700 dark:text-purple-400">
              <RefreshCw className="h-4 w-4" />
              New Loan Preview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">New Principal:</span>
              <span className="font-medium">{formatCurrency(preview.principalAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Interest ({interestRate}%):</span>
              <span className="font-medium text-red-500">+{formatCurrency(preview.interestAmount)}</span>
            </div>
            <Separator />
            <div className="flex justify-between">
              <span className="text-muted-foreground font-medium">Total Payable:</span>
              <span className="font-bold text-purple-700 dark:text-purple-400">{formatCurrency(preview.totalPayable)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total Payments:</span>
              <span className="font-medium">{preview.totalPayments} payments</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Payment per {paymentFrequency}:</span>
              <span className="font-bold text-green-600">{formatCurrency(preview.paymentPerSchedule)}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary */}
      {preview && (
        <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 text-sm">
          <p className="font-medium">Summary:</p>
          <p>Original loan will be marked as "renewed" with {formatCurrency(originalLoan.remainingBalance)} remaining balance.</p>
          <p>New loan will be created for {formatCurrency(preview.totalPayable)} total payable.</p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2 pt-4">
        <Button variant="outline" onClick={onCancel} className="flex-1">
          Cancel
        </Button>
        <Button 
          className="flex-1 bg-purple-600 hover:bg-purple-700"
          onClick={handleSubmit}
          disabled={!preview || parseFloat(principalAmount) <= 0}
        >
          <RefreshCw className="h-4 w-4 mr-1" />
          Create Renewal
        </Button>
      </div>
    </div>
  );
}

// ============ INTEREST CALCULATOR ============
function InterestCalculator() {
  const [principalAmount, setPrincipalAmount] = useState('5000');
  const [interestRate, setInterestRate] = useState('20');
  const [durationMonths, setDurationMonths] = useState('1');
  const [paymentFrequency, setPaymentFrequency] = useState<PaymentFrequency>('daily');

  const calculation = useMemo(() => {
    const principal = parseFloat(principalAmount) || 0;
    const rate = parseFloat(interestRate) || 0;
    const duration = parseInt(durationMonths) || 1;

    const interestAmount = principal * (rate / 100);
    const totalPayable = principal + interestAmount;

    let totalPayments: number;
    switch (paymentFrequency) {
      case 'daily':
        totalPayments = duration * 30;
        break;
      case 'weekly':
        totalPayments = duration * 4;
        break;
      case 'monthly':
        totalPayments = duration;
        break;
    }

    const paymentPerSchedule = Math.ceil(totalPayable / totalPayments);

    return {
      principal,
      rate,
      interestAmount,
      totalPayable,
      totalPayments,
      paymentPerSchedule,
    };
  }, [principalAmount, interestRate, durationMonths, paymentFrequency]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="calcPrincipal">Principal Amount (₱)</Label>
          <Input
            id="calcPrincipal"
            type="number"
            value={principalAmount}
            onChange={(e) => setPrincipalAmount(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="calcRate">Interest Rate (%)</Label>
          <Input
            id="calcRate"
            type="number"
            value={interestRate}
            onChange={(e) => setInterestRate(e.target.value)}
            step="0.5"
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between">
          <Label>Quick Adjustment</Label>
          <span className="text-sm font-medium text-purple-600">{interestRate}%</span>
        </div>
        <input
          type="range"
          min="0"
          max="50"
          step="1"
          value={interestRate}
          onChange={(e) => setInterestRate(e.target.value)}
          className="w-full h-2 bg-purple-200 rounded-lg appearance-none cursor-pointer dark:bg-purple-900"
        />
      </div>

      <div className="p-4 rounded-lg bg-white/50 dark:bg-black/20 space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-muted-foreground">Principal</span>
          <span className="font-semibold">{formatCurrency(calculation.principal)}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-muted-foreground">Interest ({calculation.rate}%)</span>
          <span className="font-semibold text-red-500">+{formatCurrency(calculation.interestAmount)}</span>
        </div>
        <Separator />
        <div className="flex justify-between items-center">
          <span className="font-medium">Total Payable</span>
          <span className="text-xl font-bold text-purple-600">{formatCurrency(calculation.totalPayable)}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-muted-foreground">Per {paymentFrequency}</span>
          <span className="font-bold text-green-600">{formatCurrency(calculation.paymentPerSchedule)}</span>
        </div>
      </div>
    </div>
  );
}

// ============ PIN LOCK SCREEN ============
interface PinLockScreenProps {
  onUnlock: () => void;
  storedPin: string;
  hasPinEnabled: boolean;
}

function PinLockScreen({ onUnlock, storedPin, hasPinEnabled }: PinLockScreenProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);

  const handlePinChange = (value: string) => {
    if (value.length <= 6 && /^\d*$/.test(value)) {
      setPin(value);
      setError('');
      
      if (value.length === 6) {
        if (value === storedPin) {
          onUnlock();
        } else {
          setError('Incorrect PIN');
          setShake(true);
          setTimeout(() => setShake(false), 500);
          setPin('');
        }
      }
    }
  };

  const handleKeyPress = (digit: string) => {
    if (pin.length < 6) {
      handlePinChange(pin + digit);
    }
  };

  const handleBackspace = () => {
    setPin(pin.slice(0, -1));
    setError('');
  };

  if (!hasPinEnabled) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
        <Card className="w-full max-w-sm mx-4">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full mx-auto shadow-lg shadow-blue-500/30 overflow-hidden bg-white">
                <img src="/logo.png" alt="OnlyFunds" className="h-full w-full object-cover" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-300 via-blue-400 to-blue-500 bg-clip-text text-transparent drop-shadow-lg" style={{ fontFamily: "'Playfair Display', serif", textShadow: '0 0 20px rgba(59, 130, 246, 0.5)' }}>OnlyFunds</h1>
                <p className="text-muted-foreground">Welcome!</p>
              </div>
              <Button className="w-full" onClick={onUnlock}>
                Enter App
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <Card className={`w-full max-w-sm mx-4 ${shake ? 'animate-shake' : ''}`}>
        <CardContent className="pt-6">
          <div className="text-center space-y-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-full mx-auto shadow-lg shadow-blue-500/30 overflow-hidden bg-white">
              <img src="/logo.png" alt="OnlyFunds" className="h-full w-full object-cover" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Enter PIN</h1>
              <p className="text-sm text-muted-foreground">Enter your 6-digit PIN to continue</p>
            </div>

            {/* PIN Dots */}
            <div className="flex justify-center gap-3">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className={`w-4 h-4 rounded-full border-2 transition-all ${
                    i < pin.length 
                      ? 'bg-blue-500 border-blue-500' 
                      : 'border-muted-foreground'
                  }`}
                />
              ))}
            </div>

            {error && (
              <p className="text-red-500 text-sm">{error}</p>
            )}

            {/* Keypad */}
            <div className="grid grid-cols-3 gap-3">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((key, i) => (
                <button
                  key={i}
                  onClick={() => {
                    if (key === 'del') handleBackspace();
                    else if (key) handleKeyPress(key);
                  }}
                  disabled={key === ''}
                  className={`h-14 rounded-xl font-semibold text-lg transition-all ${
                    key === '' 
                      ? 'invisible' 
                      : key === 'del'
                      ? 'bg-red-100 dark:bg-red-900/30 text-red-600 hover:bg-red-200 dark:hover:bg-red-900/50 active:scale-95'
                      : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95'
                  }`}
                >
                  {key === 'del' ? '⌫' : key}
                </button>
              ))}
            </div>

            <style jsx>{`
              @keyframes shake {
                0%, 100% { transform: translateX(0); }
                25% { transform: translateX(-10px); }
                75% { transform: translateX(10px); }
              }
              .animate-shake {
                animation: shake 0.3s ease-in-out;
              }
            `}</style>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ============ SETTINGS DIALOG ============
interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pinEnabled: boolean;
  setPinEnabled: (enabled: boolean) => void;
  storedPin: string;
  setStoredPin: (pin: string) => void;
}

function SettingsDialog({ open, onOpenChange, pinEnabled, setPinEnabled, storedPin, setStoredPin }: SettingsDialogProps) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [step, setStep] = useState<'menu' | 'change' | 'remove'>('menu');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const resetState = () => {
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setStep('menu');
    setError('');
    setSuccess('');
  };

  const handleClose = () => {
    resetState();
    onOpenChange(false);
  };

  const handleChangePin = () => {
    if (currentPin !== storedPin) {
      setError('Current PIN is incorrect');
      return;
    }
    if (newPin.length !== 6) {
      setError('New PIN must be 6 digits');
      return;
    }
    if (newPin !== confirmPin) {
      setError('PINs do not match');
      return;
    }
    
    setStoredPin(newPin);
    setSuccess('PIN changed successfully!');
    setTimeout(() => handleClose(), 1500);
  };

  const handleRemovePin = () => {
    if (currentPin !== storedPin) {
      setError('Current PIN is incorrect');
      return;
    }
    
    setPinEnabled(false);
    setSuccess('PIN removed successfully!');
    setTimeout(() => handleClose(), 1500);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription>
            Manage your app settings and PIN lock
          </DialogDescription>
        </DialogHeader>

        {success && (
          <div className="p-3 rounded-lg bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-sm">
            {success}
          </div>
        )}

        {step === 'menu' && (
          <div className="space-y-3">
            {/* Theme Toggle */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
              <div className="flex items-center gap-3">
                {resolvedTheme === 'dark' ? (
                  <Moon className="h-5 w-5 text-blue-400" />
                ) : (
                  <Sun className="h-5 w-5 text-amber-500" />
                )}
                <div>
                  <p className="font-medium">Theme</p>
                  <p className="text-sm text-muted-foreground">
                    {theme === 'system' ? 'System' : theme === 'dark' ? 'Dark' : 'Light'}
                  </p>
                </div>
              </div>
              <Select value={theme} onValueChange={setTheme}>
                <SelectTrigger className="w-[110px]">
                  <SelectValue placeholder="Theme" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="dark">Dark</SelectItem>
                  <SelectItem value="system">System</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* PIN Lock Toggle */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
              <div>
                <p className="font-medium">PIN Lock</p>
                <p className="text-sm text-muted-foreground">
                  {pinEnabled ? 'Enabled' : 'Disabled'}
                </p>
              </div>
              <Switch
                checked={pinEnabled}
                onCheckedChange={(enabled) => {
                  if (!enabled && pinEnabled) {
                    setStep('remove');
                  } else if (enabled && !pinEnabled) {
                    setStoredPin('000000');
                    setPinEnabled(true);
                    setSuccess('PIN enabled with default: 000000');
                    setTimeout(() => {
                      setSuccess('');
                      setStep('change');
                    }, 1500);
                  }
                }}
              />
            </div>

            {pinEnabled && (
              <Button 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => setStep('change')}
              >
                <Edit className="h-4 w-4 mr-2" />
                Change PIN
              </Button>
            )}
          </div>
        )}

        {step === 'change' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="currentPin">Current PIN</Label>
              <Input
                id="currentPin"
                type="password"
                maxLength={6}
                value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter current PIN"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="newPin">New PIN</Label>
              <Input
                id="newPin"
                type="password"
                maxLength={6}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter new 6-digit PIN"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPin">Confirm New PIN</Label>
              <Input
                id="confirmPin"
                type="password"
                maxLength={6}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Confirm new PIN"
              />
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => { setStep('menu'); setError(''); }} className="flex-1">
                Back
              </Button>
              <Button onClick={handleChangePin} className="flex-1">
                Save
              </Button>
            </div>
          </div>
        )}

        {step === 'remove' && (
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-sm">
              Enter your current PIN to remove PIN lock
            </div>
            <div className="space-y-2">
              <Label htmlFor="removePin">Current PIN</Label>
              <Input
                id="removePin"
                type="password"
                maxLength={6}
                value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter current PIN"
              />
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => { setStep('menu'); setError(''); }} className="flex-1">
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleRemovePin} className="flex-1">
                Remove PIN
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ============ PROFIT/LOSS DASHBOARD ============
interface ProfitLossDashboardProps {
  customers: Customer[];
  loans: Loan[];
  payments: Payment[];
  onBack: () => void;
  capitalOverride: number | null;
  setCapitalOverride: (value: number | null) => void;
}

function ProfitLossDashboard({ customers, loans, payments, onBack, capitalOverride, setCapitalOverride }: ProfitLossDashboardProps) {
  const [editCapitalOpen, setEditCapitalOpen] = useState(false);
  const [editCapitalValue, setEditCapitalValue] = useState('');
  
  // Calculate the actual capital from loans
  const calculatedCapitalDeployed = useMemo(() => {
    return loans.reduce((sum, l) => sum + l.principalAmount, 0);
  }, [loans]);
  
  // Use override if set, otherwise use calculated
  const totalCapitalDeployed = capitalOverride !== null ? capitalOverride : calculatedCapitalDeployed;
  
  // Calculate overall portfolio statistics with accurate profit tracking
  const portfolioStats = useMemo(() => {
    const allLoans = loans;
    const activeLoans = loans.filter(l => l.status === 'active');
    const completedLoans = loans.filter(l => l.status === 'completed' || l.status === 'settled');
    const renewedLoans = loans.filter(l => l.status === 'renewed');
    
    // Active capital still out in the field (from loans, not override)
    const activeCapital = activeLoans.reduce((sum, l) => sum + l.principalAmount, 0);
    
    // Total expected interest from all loans
    const totalExpectedInterest = allLoans.reduce((sum, l) => sum + l.interestAmount, 0);
    
    // Calculate REALIZED profit based on actual payments received
    // For each payment, we need to determine how much went to interest vs principal
    let realizedInterest = 0;
    let principalReturned = 0;
    
    allLoans.forEach(loan => {
      if (loan.totalPayable > 0 && loan.totalPaid > 0) {
        // Proportion of interest in the loan
        const interestProportion = loan.interestAmount / loan.totalPayable;
        const principalProportion = loan.principalAmount / loan.totalPayable;
        
        // How much of the payment went to interest (profit) and principal (capital return)
        const paidInterest = loan.totalPaid * interestProportion;
        const paidPrincipal = loan.totalPaid * principalProportion;
        
        realizedInterest += paidInterest;
        principalReturned += paidPrincipal;
      }
    });
    
    // Total collected from all payments
    const totalCollected = allLoans.reduce((sum, l) => sum + l.totalPaid, 0);
    
    // Outstanding balance (remaining to collect)
    const outstandingBalance = allLoans.reduce((sum, l) => sum + l.remainingBalance, 0);
    
    // Calculate outstanding principal (capital not yet returned)
    const outstandingPrincipal = totalCapitalDeployed - principalReturned;
    
    // Calculate outstanding interest (interest not yet collected)
    const outstandingInterest = totalExpectedInterest - realizedInterest;
    
    // Collection rate
    const totalPayable = allLoans.reduce((sum, l) => sum + l.totalPayable, 0);
    const collectionRate = totalPayable > 0 ? (totalCollected / totalPayable) * 100 : 0;
    
    // Profit margin based on realized interest
    const profitMargin = totalCapitalDeployed > 0 ? (realizedInterest / totalCapitalDeployed) * 100 : 0;
    
    // Expected profit margin (if all loans are paid)
    const expectedProfitMargin = totalCapitalDeployed > 0 ? (totalExpectedInterest / totalCapitalDeployed) * 100 : 0;
    
    // Net position: Total collected minus capital deployed (positive = profit, negative = still recovering capital)
    const netPosition = totalCollected - totalCapitalDeployed;
    
    // Capital at risk: Active loans' remaining balance
    const capitalAtRisk = activeLoans.reduce((sum, l) => sum + l.remainingBalance, 0);
    
    return {
      totalCapitalDeployed,
      activeCapital,
      totalExpectedInterest,
      realizedInterest,
      principalReturned,
      totalPayable,
      totalCollected,
      outstandingBalance,
      outstandingPrincipal,
      outstandingInterest,
      collectionRate,
      profitMargin,
      expectedProfitMargin,
      netPosition,
      capitalAtRisk,
      activeLoansCount: activeLoans.length,
      completedLoansCount: completedLoans.length,
      renewedLoansCount: renewedLoans.length,
      totalLoansCount: allLoans.length,
    };
  }, [loans, totalCapitalDeployed]);

  // Calculate per-customer statistics with accurate profit tracking
  const customerStats = useMemo(() => {
    return customers.map(customer => {
      const custLoans = loans.filter(l => l.customerId === customer.id);
      const activeLoans = custLoans.filter(l => l.status === 'active');
      const completedLoans = custLoans.filter(l => l.status === 'completed' || l.status === 'settled');
      
      // Capital released to this customer
      const capitalReleased = custLoans.reduce((sum, l) => sum + l.principalAmount, 0);
      
      // Expected interest from this customer
      const expectedInterest = custLoans.reduce((sum, l) => sum + l.interestAmount, 0);
      
      // Calculate realized interest and principal returned based on actual payments
      let realizedInterest = 0;
      let principalReturned = 0;
      
      custLoans.forEach(loan => {
        if (loan.totalPayable > 0 && loan.totalPaid > 0) {
          const interestProportion = loan.interestAmount / loan.totalPayable;
          const principalProportion = loan.principalAmount / loan.totalPayable;
          
          realizedInterest += loan.totalPaid * interestProportion;
          principalReturned += loan.totalPaid * principalProportion;
        }
      });
      
      const totalPayable = custLoans.reduce((sum, l) => sum + l.totalPayable, 0);
      const totalPaid = custLoans.reduce((sum, l) => sum + l.totalPaid, 0);
      const outstanding = custLoans.reduce((sum, l) => sum + l.remainingBalance, 0);
      
      // Outstanding principal for this customer
      const outstandingPrincipal = capitalReleased - principalReturned;
      const outstandingInterest = expectedInterest - realizedInterest;
      
      const collectionRate = totalPayable > 0 ? (totalPaid / totalPayable) * 100 : 0;
      const profitMargin = capitalReleased > 0 ? (realizedInterest / capitalReleased) * 100 : 0;
      
      return {
        customer,
        capitalReleased,
        expectedInterest,
        realizedInterest,
        principalReturned,
        outstandingPrincipal,
        outstandingInterest,
        totalPayable,
        totalPaid,
        outstanding,
        collectionRate,
        profitMargin,
        loansCount: custLoans.length,
        activeLoansCount: activeLoans.length,
        completedLoansCount: completedLoans.length,
      };
    }).sort((a, b) => b.capitalReleased - a.capitalReleased);
  }, [customers, loans]);

  const topCustomersByCapital = useMemo(() => 
    [...customerStats].sort((a, b) => b.capitalReleased - a.capitalReleased).slice(0, 5),
    [customerStats]
  );

  const topCustomersByProfit = useMemo(() => 
    [...customerStats].sort((a, b) => b.realizedInterest - a.realizedInterest).slice(0, 5),
    [customerStats]
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur pt-[env(safe-area-inset-top)]">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={onBack}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full shadow-md shadow-blue-500/20 overflow-hidden bg-white">
                  <img src="/logo.png" alt="OnlyFunds" className="h-full w-full object-cover" />
                </div>
                <div>
                  <h1 className="text-xl font-bold bg-gradient-to-r from-green-400 to-emerald-500 bg-clip-text text-transparent">Profit & Loss</h1>
                  <p className="text-xs text-muted-foreground">Portfolio Analytics</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {/* Total Capital Deployed */}
          <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-cyan-50 dark:border-blue-900 dark:from-blue-950/50 dark:to-cyan-950/50">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm text-muted-foreground">Capital Deployed</p>
                    {capitalOverride !== null && (
                      <Badge variant="secondary" className="text-xs">Manual</Badge>
                    )}
                  </div>
                  <p className="text-2xl font-bold text-blue-700 dark:text-blue-400">
                    {formatCurrency(totalCapitalDeployed)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Returned: {formatCurrency(portfolioStats.principalReturned)}
                  </p>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                    <Wallet className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="flex gap-1 mt-1">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-6 w-6"
                      onClick={() => {
                        setEditCapitalValue(totalCapitalDeployed.toString());
                        setEditCapitalOpen(true);
                      }}
                    >
                      <Pencil className="h-3 w-3 text-blue-600" />
                    </Button>
                    {capitalOverride !== null && (
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-6 w-6"
                        onClick={() => setCapitalOverride(null)}
                      >
                        <RotateCcw className="h-3 w-3 text-muted-foreground" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Realized Interest Profit */}
          <Card className="border-green-200 bg-gradient-to-br from-green-50 to-emerald-50 dark:border-green-900 dark:from-green-950/50 dark:to-emerald-950/50">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Realized Profit</p>
                  <p className="text-2xl font-bold text-green-700 dark:text-green-400">
                    {formatCurrency(portfolioStats.realizedInterest)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Expected: {formatCurrency(portfolioStats.totalExpectedInterest)}
                  </p>
                </div>
                <div className="h-12 w-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-green-600 dark:text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Total Collected */}
          <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-cyan-50 dark:border-blue-900 dark:from-blue-950/50 dark:to-cyan-950/50">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Collected</p>
                  <p className="text-2xl font-bold text-blue-700 dark:text-blue-400">
                    {formatCurrency(portfolioStats.totalCollected)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {portfolioStats.collectionRate.toFixed(1)}% collection rate
                  </p>
                </div>
                <div className="h-12 w-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                  <DollarSign className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Outstanding Balance */}
          <Card className="border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 dark:border-amber-900 dark:from-amber-950/50 dark:to-orange-950/50">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Outstanding</p>
                  <p className="text-2xl font-bold text-amber-700 dark:text-amber-400">
                    {formatCurrency(portfolioStats.outstandingBalance)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Principal: {formatCurrency(portfolioStats.outstandingPrincipal)}
                  </p>
                </div>
                <div className="h-12 w-12 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                  <ArrowUpRight className="h-6 w-6 text-amber-600 dark:text-amber-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Edit Capital Dialog */}
        <Dialog open={editCapitalOpen} onOpenChange={setEditCapitalOpen}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Adjust Capital Deployed</DialogTitle>
              <DialogDescription>
                Manually set your total capital deployed amount
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="capitalAmount">Capital Amount (₱)</Label>
                <Input
                  id="capitalAmount"
                  type="number"
                  value={editCapitalValue}
                  onChange={(e) => setEditCapitalValue(e.target.value)}
                  placeholder="Enter amount"
                />
                <p className="text-xs text-muted-foreground">
                  Calculated from loans: {formatCurrency(calculatedCapitalDeployed)}
                </p>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => {
                    setCapitalOverride(null);
                    setEditCapitalOpen(false);
                  }}
                >
                  Reset to Calculated
                </Button>
                <Button 
                  className="flex-1"
                  onClick={() => {
                    const value = parseFloat(editCapitalValue);
                    if (!isNaN(value) && value >= 0) {
                      setCapitalOverride(value);
                      setEditCapitalOpen(false);
                    }
                  }}
                >
                  Save
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Net Position Card */}
        <Card className={`${portfolioStats.netPosition >= 0 ? 'border-green-200 bg-gradient-to-br from-green-50 to-emerald-50 dark:border-green-900 dark:from-green-950/50 dark:to-emerald-950/50' : 'border-red-200 bg-gradient-to-br from-red-50 to-rose-50 dark:border-red-900 dark:from-red-950/50 dark:to-rose-950/50'}`}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Net Position</p>
                <p className={`text-3xl font-bold ${portfolioStats.netPosition >= 0 ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>
                  {portfolioStats.netPosition >= 0 ? '+' : ''}{formatCurrency(portfolioStats.netPosition)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {portfolioStats.netPosition >= 0 
                    ? 'Profit recovered above capital deployed!' 
                    : `${formatCurrency(Math.abs(portfolioStats.netPosition))} more needed to recover capital`}
                </p>
              </div>
              <div className={`h-14 w-14 rounded-full flex items-center justify-center ${portfolioStats.netPosition >= 0 ? 'bg-green-100 dark:bg-green-900/30' : 'bg-red-100 dark:bg-red-900/30'}`}>
                {portfolioStats.netPosition >= 0 ? (
                  <TrendingUp className="h-7 w-7 text-green-600 dark:text-green-400" />
                ) : (
                  <ArrowUpRight className="h-7 w-7 text-red-600 dark:text-red-400" />
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Portfolio Performance */}
        <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 dark:border-emerald-900 dark:from-emerald-950/50 dark:to-teal-950/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
              <PieChart className="h-5 w-5" />
              Portfolio Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 md:grid-cols-4">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Realized ROI</p>
                <p className="text-3xl font-bold text-emerald-600">{portfolioStats.profitMargin.toFixed(1)}%</p>
                <p className="text-xs text-muted-foreground">Based on payments</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Expected ROI</p>
                <p className="text-3xl font-bold text-blue-600">{portfolioStats.expectedProfitMargin.toFixed(1)}%</p>
                <p className="text-xs text-muted-foreground">If all loans paid</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Active Loans</p>
                <p className="text-3xl font-bold text-blue-600">{portfolioStats.activeLoansCount}</p>
                <p className="text-xs text-muted-foreground">of {portfolioStats.totalLoansCount} total</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Completed Loans</p>
                <p className="text-3xl font-bold text-green-600">{portfolioStats.completedLoansCount}</p>
                <p className="text-xs text-muted-foreground">Fully paid/settled</p>
              </div>
            </div>
            
            <div className="mt-6 space-y-2">
              <div className="flex justify-between text-sm">
                <span>Collection Progress</span>
                <span className="font-medium">{portfolioStats.collectionRate.toFixed(1)}%</span>
              </div>
              <Progress value={portfolioStats.collectionRate} className="h-3" />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{formatCurrency(portfolioStats.totalCollected)} collected</span>
                <span>{formatCurrency(portfolioStats.outstandingBalance)} remaining</span>
              </div>
            </div>
            
            <div className="mt-4 pt-4 border-t">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Outstanding Principal</p>
                  <p className="font-bold text-blue-600">{formatCurrency(portfolioStats.outstandingPrincipal)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Outstanding Interest</p>
                  <p className="font-bold text-green-600">{formatCurrency(portfolioStats.outstandingInterest)}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Top Customers */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Wallet className="h-5 w-5 text-blue-500" />
                Top Customers by Capital
              </CardTitle>
            </CardHeader>
            <CardContent>
              {topCustomersByCapital.length === 0 ? (
                <p className="text-center text-muted-foreground py-4">No data yet</p>
              ) : (
                <div className="space-y-3">
                  {topCustomersByCapital.map((stat, index) => (
                    <div key={stat.customer.id} className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-sm font-bold text-blue-600">
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{stat.customer.name}</p>
                        <p className="text-xs text-muted-foreground">{stat.loansCount} loan(s)</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-blue-600">{formatCurrency(stat.capitalReleased)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <TrendingUp className="h-5 w-5 text-green-500" />
                Top Customers by Profit
              </CardTitle>
            </CardHeader>
            <CardContent>
              {topCustomersByProfit.length === 0 ? (
                <p className="text-center text-muted-foreground py-4">No data yet</p>
              ) : (
                <div className="space-y-3">
                  {topCustomersByProfit.map((stat, index) => (
                    <div key={stat.customer.id} className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-sm font-bold text-green-600">
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{stat.customer.name}</p>
                        <p className="text-xs text-muted-foreground">{stat.collectionRate.toFixed(0)}% collected</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-green-600">{formatCurrency(stat.realizedInterest)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Per-Customer Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Users className="h-5 w-5" />
              Per-Customer Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            {customerStats.length === 0 ? (
              <div className="text-center py-8">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No customers yet.</p>
              </div>
            ) : (
              <ScrollArea className="h-[400px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Customer</TableHead>
                      <TableHead className="text-right">Capital</TableHead>
                      <TableHead className="text-right">Realized Profit</TableHead>
                      <TableHead className="text-right">Collected</TableHead>
                      <TableHead className="text-right">Outstanding</TableHead>
                      <TableHead className="text-right">ROI</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customerStats.map(stat => (
                      <TableRow key={stat.customer.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{stat.customer.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {stat.loansCount} loan(s) • {stat.activeLoansCount} active
                            </p>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <p className="font-semibold text-blue-600">{formatCurrency(stat.capitalReleased)}</p>
                          <p className="text-xs text-muted-foreground">{formatCurrency(stat.principalReturned)} returned</p>
                        </TableCell>
                        <TableCell className="text-right">
                          <p className="font-semibold text-green-600">{formatCurrency(stat.realizedInterest)}</p>
                          <p className="text-xs text-muted-foreground">of {formatCurrency(stat.expectedInterest)}</p>
                        </TableCell>
                        <TableCell className="text-right">
                          <p className="font-semibold text-blue-600">{formatCurrency(stat.totalPaid)}</p>
                        </TableCell>
                        <TableCell className="text-right">
                          <p className="font-semibold text-amber-600">{formatCurrency(stat.outstanding)}</p>
                          <p className="text-xs text-muted-foreground">{formatCurrency(stat.outstandingPrincipal)} principal</p>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex flex-col items-end gap-1">
                            <span className="font-bold text-emerald-600">{stat.profitMargin.toFixed(1)}%</span>
                            <div className="flex items-center gap-1">
                              <Progress value={stat.collectionRate} className="h-1.5 w-12" />
                              <span className="text-xs text-muted-foreground">{stat.collectionRate.toFixed(0)}%</span>
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </main>

      <footer className="border-t py-4 mt-auto pb-[env(safe-area-inset-bottom)]">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>Profit calculated proportionally from actual payments received</p>
        </div>
      </footer>
    </div>
  );
}

// ============ MAIN APP ============
export default function IponLendingTracker() {
  // PIN Lock State
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pinEnabled, setPinEnabled] = useSyncedStorage<boolean>('ipon-pin-enabled', true);
  const [storedPin, setStoredPin] = useSyncedStorage<string>('ipon-pin', '000000');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showProfitLoss, setShowProfitLoss] = useState(false);
  
  // Capital Override for P&L (stored in localStorage for persistence)
  const [capitalOverride, setCapitalOverride] = useSyncedStorage<number | null>('ipon-capital-override', null);

  // Storage
  const [customers, setCustomers] = useSyncedStorage<Customer[]>('ipon-customers', []);
  const [loans, setLoans] = useSyncedStorage<Loan[]>('ipon-loans', []);
  const [payments, setPayments] = useSyncedStorage<Payment[]>('ipon-payments', []);
  const [savingsEntries, setSavingsEntries] = useSyncedStorage<SavingsEntry[]>('ipon-savings', []);
  const [savingsGoals, setSavingsGoals] = useSyncedStorage<SavingsGoal[]>('ipon-goals', []);

  // UI State
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [customerDialogOpen, setCustomerDialogOpen] = useState(false);
  const [loanDialogOpen, setLoanDialogOpen] = useState(false);
  const [savingsDialogOpen, setSavingsDialogOpen] = useState(false);
  const [goalDialogOpen, setGoalDialogOpen] = useState(false);
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{ type: 'customer' | 'loan' | 'savings'; id: string } | null>(null);
  const [settleDialogOpen, setSettleDialogOpen] = useState(false);
  const [renewDialogOpen, setRenewDialogOpen] = useState(false);
  const [selectedLoanForAction, setSelectedLoanForAction] = useState<Loan | null>(null);

  // Customer Tab State
  const [customerTab, setCustomerTab] = useState('dashboard');
  
  // Calendar Loan Selection
  const [selectedCalendarLoanId, setSelectedCalendarLoanId] = useState<string | null>(null);

  // Auto-mark missed payments
  useEffect(() => {
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    
    const hasMissedPayments = payments.some(p => {
      const scheduledDate = new Date(p.scheduledDate);
      const scheduledStr = `${scheduledDate.getFullYear()}-${String(scheduledDate.getMonth() + 1).padStart(2, '0')}-${String(scheduledDate.getDate()).padStart(2, '0')}`;
      return p.status === 'pending' && scheduledStr < todayStr;
    });

    if (hasMissedPayments) {
      setPayments(prev => prev.map(p => {
        const scheduledDate = new Date(p.scheduledDate);
        const scheduledStr = `${scheduledDate.getFullYear()}-${String(scheduledDate.getMonth() + 1).padStart(2, '0')}-${String(scheduledDate.getDate()).padStart(2, '0')}`;
        if (p.status === 'pending' && scheduledStr < todayStr) {
          return { ...p, status: 'missed' as const, updatedAt: now.toISOString() };
        }
        return p;
      }));
    }
  }, []);

  // ============ CUSTOMER OPERATIONS ============
  const handleCreateCustomer = useCallback((data: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const newCustomer: Customer = {
      ...data,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };
    setCustomers(prev => [...prev, newCustomer]);
    setCustomerDialogOpen(false);
    setEditCustomer(null);
  }, [setCustomers]);

  const handleUpdateCustomer = useCallback((data: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (!editCustomer) return;
    setCustomers(prev => prev.map(c => 
      c.id === editCustomer.id 
        ? { ...c, ...data, updatedAt: new Date().toISOString() }
        : c
    ));
    setCustomerDialogOpen(false);
    setEditCustomer(null);
  }, [editCustomer, setCustomers]);

  const handleDeleteCustomer = useCallback(async (customerId: string) => {
    try {
      // Call DELETE API
      const response = await fetch(`/api/customers/${customerId}`, {
        method: 'DELETE',
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to delete customer');
      }

      // Remove from local state
      setCustomers(prev => prev.filter(c => c.id !== customerId));
      setLoans(prev => prev.filter(l => l.customerId !== customerId));
      setPayments(prev => prev.filter(p => p.customerId !== customerId));
      setSavingsEntries(prev => prev.filter(e => e.customerId !== customerId));
      setSavingsGoals(prev => prev.filter(g => g.customerId !== customerId));
      if (selectedCustomerId === customerId) {
        setSelectedCustomerId(null);
      }
    } catch (error) {
      console.error('Delete customer error:', error);
      alert(error instanceof Error ? error.message : 'Failed to delete customer');
    }
  }, [setCustomers, setLoans, setPayments, setSavingsEntries, setSavingsGoals, selectedCustomerId]);

  // ============ LOAN OPERATIONS ============
  const handleCreateLoan = useCallback((loanData: Omit<Loan, 'id' | 'customerId' | 'totalPaid' | 'remainingBalance' | 'status' | 'createdAt' | 'updatedAt'>) => {
    if (!selectedCustomerId) return;
    
    const now = new Date().toISOString();
    const newLoan: Loan = {
      ...loanData,
      id: generateId(),
      customerId: selectedCustomerId,
      totalPaid: 0,
      remainingBalance: loanData.totalPayable,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    };

    const scheduledPayments = generateScheduledPayments(newLoan, selectedCustomerId).map(p => ({
      ...p,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    })) as Payment[];

    setLoans(prev => [...prev, newLoan]);
    setPayments(prev => [...prev, ...scheduledPayments]);
    setLoanDialogOpen(false);
  }, [selectedCustomerId, setLoans, setPayments]);

  const handleUpdatePayment = useCallback((payment: Payment) => {
    setPayments(prev => prev.map(p => p.id === payment.id ? payment : p));
    
    // Update loan totals
    setPayments(prev => {
      const loanPayments = prev.filter(p => p.loanId === payment.loanId);
      const updatedLoanPayments = loanPayments.map(p => p.id === payment.id ? payment : p);
      
      const totalPaid = updatedLoanPayments
        .filter(p => p.status === 'paid')
        .reduce((sum, p) => sum + p.amount, 0);

      setLoans(loansPrev => loansPrev.map(loan => {
        if (loan.id !== payment.loanId) return loan;
        const remainingBalance = loan.totalPayable - totalPaid;
        return {
          ...loan,
          totalPaid,
          remainingBalance,
          status: remainingBalance <= 0 ? 'completed' : loan.status === 'active' ? 'active' : loan.status,
          updatedAt: new Date().toISOString(),
        };
      }));
      
      return prev;
    });
  }, [setPayments, setLoans]);

  const handleDeleteLoan = useCallback(async (loanId: string) => {
    try {
      // Call DELETE API
      const response = await fetch(`/api/loans/${loanId}`, {
        method: 'DELETE',
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to delete loan');
      }

      // Remove from local state
      setLoans(prev => prev.filter(l => l.id !== loanId));
      setPayments(prev => prev.filter(p => p.loanId !== loanId));
    } catch (error) {
      console.error('Delete loan error:', error);
      alert(error instanceof Error ? error.message : 'Failed to delete loan');
    }
  }, [setLoans, setPayments]);

  const handleSettleLoan = useCallback((loanId: string, notes?: string) => {
    const now = new Date().toISOString();
    setLoans(prev => prev.map(loan => {
      if (loan.id !== loanId) return loan;
      return {
        ...loan,
        status: 'settled' as const,
        settledDate: now,
        notes: notes || loan.notes,
        updatedAt: now,
      };
    }));
  }, [setLoans]);

  const handleRenewLoan = useCallback((originalLoanId: string, newLoanData: Omit<Loan, 'id' | 'customerId' | 'totalPaid' | 'remainingBalance' | 'status' | 'createdAt' | 'updatedAt' | 'renewedFromLoanId'>) => {
    if (!selectedCustomerId) return;
    
    const now = new Date().toISOString();
    
    // Mark original loan as renewed with proper notes
    setLoans(prev => prev.map(loan => {
      if (loan.id !== originalLoanId) return loan;
      return {
        ...loan,
        status: 'renewed' as const,
        notes: `Renewed to new loan on ${formatDate(now)}`,
        renewedDate: now,
        updatedAt: now,
      };
    }));

    // Create new loan with reference to the original
    const newLoan: Loan = {
      ...newLoanData,
      id: generateId(),
      customerId: selectedCustomerId,
      totalPaid: 0,
      remainingBalance: newLoanData.totalPayable,
      status: 'active',
      renewedFromLoanId: originalLoanId,
      createdAt: now,
      updatedAt: now,
    };

    // Generate new scheduled payments for the renewed loan
    const scheduledPayments = generateScheduledPayments(newLoan, selectedCustomerId).map(p => ({
      ...p,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    })) as Payment[];

    // Add new loan and its payments
    setLoans(prev => [...prev, newLoan]);
    setPayments(prev => [...prev, ...scheduledPayments]);
  }, [selectedCustomerId, setLoans, setPayments]);

  // ============ SAVINGS OPERATIONS ============
  const handleAddSavings = useCallback((amount: number, note: string) => {
    if (!selectedCustomerId) return;
    
    const entry: SavingsEntry = {
      id: generateId(),
      customerId: selectedCustomerId,
      amount,
      date: new Date().toISOString(),
      note,
      createdAt: new Date().toISOString(),
    };
    setSavingsEntries(prev => [...prev, entry]);
    setSavingsDialogOpen(false);
  }, [selectedCustomerId, setSavingsEntries]);

  const handleDeleteSavings = useCallback(async (id: string) => {
    try {
      // Call DELETE API
      const response = await fetch(`/api/savings/${id}`, {
        method: 'DELETE',
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to delete savings entry');
      }

      // Remove from local state
      setSavingsEntries(prev => prev.filter(e => e.id !== id));
    } catch (error) {
      console.error('Delete savings error:', error);
      alert(error instanceof Error ? error.message : 'Failed to delete savings entry');
    }
  }, [setSavingsEntries]);

  // ============ COMPUTED VALUES ============
  const selectedCustomer = useMemo(() => 
    customers.find(c => c.id === selectedCustomerId) || null,
    [customers, selectedCustomerId]
  );

  const filteredCustomers = useMemo(() => {
    if (!searchQuery.trim()) return customers;
    const query = searchQuery.toLowerCase();
    return customers.filter(c => 
      c.name.toLowerCase().includes(query) ||
      c.phone?.toLowerCase().includes(query) ||
      c.email?.toLowerCase().includes(query)
    );
  }, [customers, searchQuery]);

  const customerLoans = useMemo(() =>
    loans.filter(l => l.customerId === selectedCustomerId),
    [loans, selectedCustomerId]
  );

  const customerPayments = useMemo(() =>
    payments.filter(p => p.customerId === selectedCustomerId),
    [payments, selectedCustomerId]
  );

  const customerSavings = useMemo(() =>
    savingsEntries.filter(e => e.customerId === selectedCustomerId),
    [savingsEntries, selectedCustomerId]
  );

  const customerSavingsTotal = useMemo(() =>
    customerSavings.reduce((sum, e) => sum + e.amount, 0),
    [customerSavings]
  );

  const customerSavingsGoal = useMemo(() =>
    savingsGoals.find(g => g.customerId === selectedCustomerId),
    [savingsGoals, selectedCustomerId]
  );

  const customerStats = useMemo(() => {
    const activeLoans = customerLoans.filter(l => l.status === 'active');
    const totalLoanAmount = activeLoans.reduce((sum, l) => sum + l.principalAmount, 0);
    const totalInterest = activeLoans.reduce((sum, l) => sum + l.interestAmount, 0);
    const totalPayable = activeLoans.reduce((sum, l) => sum + l.totalPayable, 0);
    const totalPaid = activeLoans.reduce((sum, l) => sum + l.totalPaid, 0);
    const totalRemaining = activeLoans.reduce((sum, l) => sum + l.remainingBalance, 0);

    return {
      activeLoans: activeLoans.length,
      totalLoanAmount,
      totalInterest,
      totalPayable,
      totalPaid,
      totalRemaining,
      totalSavings: customerSavingsTotal,
    };
  }, [customerLoans, customerSavingsTotal]);

  // ============ PDF EXPORT ============
  const generatePDF = useCallback(() => {
    if (!selectedCustomer) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    
    doc.setFontSize(20);
    doc.text('Customer Report', pageWidth / 2, 20, { align: 'center' });
    
    doc.setFontSize(14);
    doc.text(selectedCustomer.name, pageWidth / 2, 30, { align: 'center' });
    
    let y = 45;
    doc.setFontSize(12);
    
    if (selectedCustomer.phone) {
      doc.text(`Phone: ${selectedCustomer.phone}`, 20, y);
      y += 8;
    }
    if (selectedCustomer.email) {
      doc.text(`Email: ${selectedCustomer.email}`, 20, y);
      y += 8;
    }
    y += 10;
    
    // Financial Summary
    doc.setFontSize(14);
    doc.text('Financial Summary', 20, y);
    y += 10;
    
    doc.setFontSize(11);
    doc.text(`Total Loans: ${customerLoans.length}`, 20, y);
    y += 8;
    doc.text(`Total Borrowed: ${formatCurrency(customerStats.totalLoanAmount)}`, 20, y);
    y += 8;
    doc.text(`Total Interest: ${formatCurrency(customerStats.totalInterest)}`, 20, y);
    y += 8;
    doc.text(`Total Paid: ${formatCurrency(customerStats.totalPaid)}`, 20, y);
    y += 8;
    doc.text(`Remaining Balance: ${formatCurrency(customerStats.totalRemaining)}`, 20, y);
    y += 8;
    doc.text(`Total Savings: ${formatCurrency(customerStats.totalSavings)}`, 20, y);
    y += 15;
    
    // Loan Details
    if (customerLoans.length > 0) {
      doc.setFontSize(14);
      doc.text('Loan Details', 20, y);
      y += 10;
      
      customerLoans.forEach((loan, index) => {
        if (y > 250) {
          doc.addPage();
          y = 20;
        }
        doc.setFontSize(10);
        doc.text(`${index + 1}. ${formatCurrency(loan.totalPayable)} - ${loan.paymentFrequency} - Status: ${loan.status}`, 20, y);
        y += 6;
        doc.text(`   Paid: ${formatCurrency(loan.totalPaid)} / Remaining: ${formatCurrency(loan.remainingBalance)}`, 20, y);
        y += 10;
      });
    }
    
    doc.setFontSize(10);
    doc.setTextColor(128, 128, 128);
    doc.text(`Generated on ${formatDateTime(new Date().toISOString())}`, pageWidth / 2, 285, { align: 'center' });
    
    doc.save(`customer-report-${selectedCustomer.name.replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.pdf`);
  }, [selectedCustomer, customerLoans, customerStats]);

  // ============ RENDER ============
  // PIN Lock Screen
  if (!isUnlocked) {
    return (
      <>
        <PinLockScreen
          onUnlock={() => setIsUnlocked(true)}
          storedPin={storedPin}
          hasPinEnabled={pinEnabled}
        />
        <SettingsDialog
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
          pinEnabled={pinEnabled}
          setPinEnabled={setPinEnabled}
          storedPin={storedPin}
          setStoredPin={setStoredPin}
        />
      </>
    );
  }

  // Profit/Loss Dashboard View
  if (showProfitLoss) {
    return (
      <ProfitLossDashboard
        customers={customers}
        loans={loans}
        payments={payments}
        onBack={() => setShowProfitLoss(false)}
        capitalOverride={capitalOverride}
        setCapitalOverride={setCapitalOverride}
      />
    );
  }

  // Customer List View
  if (!selectedCustomerId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
        <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur pt-[env(safe-area-inset-top)]">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full shadow-md shadow-blue-500/20 overflow-hidden bg-white">
                  <img src="/logo.png" alt="OnlyFunds" className="h-full w-full object-cover" />
                </div>
                <div>
                  <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 via-blue-500 to-blue-600 bg-clip-text text-transparent" style={{ fontFamily: "'Playfair Display', serif" }}>OnlyFunds</h1>
                  <p className="text-xs text-muted-foreground">Customer Management System</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setShowProfitLoss(true)}
                  className="gap-1 bg-gradient-to-r from-green-50 to-emerald-50 border-green-200 text-green-700 hover:bg-green-100 dark:from-green-950/50 dark:to-emerald-950/50 dark:border-green-800 dark:text-green-400"
                >
                  <TrendingUp className="h-4 w-4" />
                  <span className="hidden sm:inline">P&L</span>
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon"
                  onClick={() => setSettingsOpen(true)}
                  title="Settings"
                >
                  <Settings className="h-5 w-5" />
                </Button>
                <SyncIndicator />
                <Dialog open={customerDialogOpen} onOpenChange={setCustomerDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="gap-1">
                      <Plus className="h-4 w-4" />
                      <span className="hidden sm:inline">New Customer</span>
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create New Customer</DialogTitle>
                      <DialogDescription>Add a new customer to track their loans and savings</DialogDescription>
                    </DialogHeader>
                    <CustomerForm onSubmit={handleCreateCustomer} onCancel={() => setCustomerDialogOpen(false)} />
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-4 py-6">
          {/* Search */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search customers by name, phone, or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Customer List */}
          {filteredCustomers.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16">
                <Users className="h-16 w-16 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Customers Yet</h3>
                <p className="text-muted-foreground text-center mb-4">
                  {searchQuery ? 'No customers match your search' : 'Start by adding your first customer'}
                </p>
                {!searchQuery && (
                  <Button onClick={() => setCustomerDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add First Customer
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredCustomers.map(customer => {
                const custLoans = loans.filter(l => l.customerId === customer.id);
                const custSavings = savingsEntries.filter(e => e.customerId === customer.id);
                const totalSavings = custSavings.reduce((sum, e) => sum + e.amount, 0);
                const activeLoans = custLoans.filter(l => l.status === 'active');
                const totalBalance = activeLoans.reduce((sum, l) => sum + l.remainingBalance, 0);

                return (
                  <Card
                    key={customer.id}
                    className="cursor-pointer hover:shadow-lg transition-shadow"
                    onClick={() => setSelectedCustomerId(customer.id)}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-yellow-100 to-amber-100 dark:from-yellow-900/50 dark:to-amber-900/50">
                          <User className="h-6 w-6 text-amber-600 dark:text-amber-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-lg truncate">{customer.name}</h3>
                          <div className="space-y-1 mt-2">
                            {customer.phone && (
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Phone className="h-3 w-3" />
                                <span>{customer.phone}</span>
                              </div>
                            )}
                            {customer.email && (
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Mail className="h-3 w-3" />
                                <span className="truncate">{customer.email}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t">
                        <div className="text-center">
                          <p className="text-lg font-bold text-red-500">{custLoans.length}</p>
                          <p className="text-xs text-muted-foreground">Loans</p>
                        </div>
                        <div className="text-center">
                          <p className="text-lg font-bold text-green-600">{formatCurrency(totalSavings)}</p>
                          <p className="text-xs text-muted-foreground">Savings</p>
                        </div>
                        <div className="text-center">
                          <p className="text-lg font-bold text-amber-500">{formatCurrency(totalBalance)}</p>
                          <p className="text-xs text-muted-foreground">Balance</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </main>

        <footer className="border-t py-4 mt-auto pb-[env(safe-area-inset-bottom)]">
          <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
            <p>{customers.length} customer{customers.length !== 1 ? 's' : ''} • Click a customer to view their dashboard</p>
          </div>
        </footer>

        {/* Settings Dialog */}
        <SettingsDialog
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
          pinEnabled={pinEnabled}
          setPinEnabled={setPinEnabled}
          storedPin={storedPin}
          setStoredPin={setStoredPin}
        />
      </div>
    );
  }

  // Customer Dashboard View
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={() => setSelectedCustomerId(null)}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-yellow-100 to-amber-100 dark:from-yellow-900/50 dark:to-amber-900/50">
                  <User className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <h1 className="text-xl font-bold">{selectedCustomer?.name}</h1>
                  <p className="text-xs text-muted-foreground">Customer Dashboard</p>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => {
                setEditCustomer(selectedCustomer || null);
                setCustomerDialogOpen(true);
              }}>
                <Edit className="h-4 w-4 mr-1" />
                Edit
              </Button>
              <Button variant="outline" size="sm" onClick={generatePDF}>
                <Download className="h-4 w-4 mr-1" />
                PDF
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                onClick={() => {
                  if (selectedCustomerId) {
                    setItemToDelete({ type: 'customer', id: selectedCustomerId });
                    setDeleteConfirmOpen(true);
                  }
                }}
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Delete
              </Button>
              <Dialog open={loanDialogOpen} onOpenChange={setLoanDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="gap-1">
                    <Plus className="h-4 w-4" />
                    <span className="hidden sm:inline">New Loan</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Create New Loan</DialogTitle>
                    <DialogDescription>Loan for {selectedCustomer?.name}</DialogDescription>
                  </DialogHeader>
                  <LoanForm onSubmit={handleCreateLoan} onCancel={() => setLoanDialogOpen(false)} />
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <Tabs value={customerTab} onValueChange={setCustomerTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="dashboard" className="gap-1 text-xs sm:text-sm">
              <TrendingUp className="h-4 w-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </TabsTrigger>
            <TabsTrigger value="loans" className="gap-1 text-xs sm:text-sm">
              <Wallet className="h-4 w-4" />
              <span className="hidden sm:inline">Loans</span>
            </TabsTrigger>
            <TabsTrigger value="calendar" className="gap-1 text-xs sm:text-sm">
              <CalendarIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Calendar</span>
            </TabsTrigger>
            <TabsTrigger value="savings" className="gap-1 text-xs sm:text-sm">
              <PiggyBank className="h-4 w-4" />
              <span className="hidden sm:inline">Savings</span>
            </TabsTrigger>
            <TabsTrigger value="compute" className="gap-1 text-xs sm:text-sm">
              <Calculator className="h-4 w-4" />
              <span className="hidden sm:inline">Compute</span>
            </TabsTrigger>
          </TabsList>

          {/* DASHBOARD */}
          <TabsContent value="dashboard" className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {/* Loan Summary */}
              <Card className="border-red-200 bg-gradient-to-br from-red-50 to-rose-50 dark:border-red-900 dark:from-red-950/50 dark:to-rose-950/50">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-red-700 dark:text-red-400">
                    <Wallet className="h-5 w-5" />
                    Loans Overview
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Active Loans</span>
                    <span className="font-bold text-red-600">{customerStats.activeLoans}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Total Principal</span>
                    <span className="font-medium">{formatCurrency(customerStats.totalLoanAmount)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Total Interest</span>
                    <span className="font-medium text-red-500">{formatCurrency(customerStats.totalInterest)}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Payable</span>
                    <span className="font-bold">{formatCurrency(customerStats.totalPayable)}</span>
                  </div>
                </CardContent>
              </Card>

              {/* Payment Progress */}
              <Card className="border-amber-200 bg-gradient-to-br from-amber-50 to-yellow-50 dark:border-amber-900 dark:from-amber-950/50 dark:to-yellow-950/50">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
                    <TrendingUp className="h-5 w-5" />
                    Payment Progress
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Total Paid</span>
                    <span className="font-bold text-green-600">{formatCurrency(customerStats.totalPaid)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Remaining</span>
                    <span className="font-medium text-red-500">{formatCurrency(customerStats.totalRemaining)}</span>
                  </div>
                  <div className="space-y-2">
                    <Progress 
                      value={(customerStats.totalPaid / customerStats.totalPayable) * 100 || 0} 
                      className="h-3"
                    />
                    <p className="text-xs text-center text-muted-foreground">
                      {customerStats.totalPayable > 0 
                        ? `${((customerStats.totalPaid / customerStats.totalPayable) * 100).toFixed(1)}% paid`
                        : 'No active loans'}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Savings */}
              <Card className="border-green-200 bg-gradient-to-br from-green-50 to-emerald-50 dark:border-green-900 dark:from-green-950/50 dark:to-emerald-950/50">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-green-700 dark:text-green-400">
                    <PiggyBank className="h-5 w-5" />
                    Savings (Ipon)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Savings</span>
                    <span className="font-bold text-green-600">{formatCurrency(customerStats.totalSavings)}</span>
                  </div>
                  {customerSavingsGoal && (
                    <div className="space-y-2">
                      <Progress 
                        value={(customerSavingsTotal / customerSavingsGoal.targetAmount) * 100} 
                        className="h-3"
                      />
                      <p className="text-xs text-center text-muted-foreground">
                        {((customerSavingsTotal / customerSavingsGoal.targetAmount) * 100).toFixed(1)}% of {formatCurrency(customerSavingsGoal.targetAmount)} goal
                      </p>
                    </div>
                  )}
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full border-green-300 text-green-700 hover:bg-green-100"
                    onClick={() => setCustomerTab('savings')}
                  >
                    Add Savings
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* Customer Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Customer Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {selectedCustomer?.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span>{selectedCustomer.phone}</span>
                    </div>
                  )}
                  {selectedCustomer?.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span>{selectedCustomer.email}</span>
                    </div>
                  )}
                  {selectedCustomer?.address && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span>{selectedCustomer.address}</span>
                    </div>
                  )}
                </div>
                {selectedCustomer?.notes && (
                  <div className="mt-4 pt-4 border-t">
                    <p className="text-sm text-muted-foreground">{selectedCustomer.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* LOANS */}
          <TabsContent value="loans" className="space-y-6">
            {customerLoans.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Wallet className="h-16 w-16 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Loans Yet</h3>
                  <p className="text-muted-foreground text-center mb-4">
                    Create a loan for this customer
                  </p>
                  <Button onClick={() => setLoanDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Loan
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {customerLoans.map(loan => {
                  const loanPayments = customerPayments.filter(p => p.loanId === loan.id);
                  const progress = (loan.totalPaid / loan.totalPayable) * 100;

                  return (
                    <Card key={loan.id} className={loan.status === 'renewed' ? 'border-purple-300 bg-purple-50/30' : loan.status === 'settled' ? 'border-green-300 bg-green-50/30' : ''}>
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="text-lg flex items-center gap-2">
                              {formatCurrency(loan.totalPayable)} Loan
                              {loan.renewedFromLoanId && (
                                <Badge variant="outline" className="text-xs border-purple-400 text-purple-600">Renewed</Badge>
                              )}
                            </CardTitle>
                            <CardDescription>
                              {formatDate(loan.startDate)} - {formatDate(loan.endDate)} • {loan.paymentFrequency} payments
                              {loan.settledDate && (
                                <span className="block text-green-600">Settled on {formatDate(loan.settledDate)}</span>
                              )}
                              {loan.renewedDate && (
                                <span className="block text-purple-600">Renewed on {formatDate(loan.renewedDate)}</span>
                              )}
                            </CardDescription>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={
                              loan.status === 'completed' ? 'default' : 
                              loan.status === 'settled' ? 'default' : 
                              loan.status === 'renewed' ? 'secondary' : 
                              'secondary'
                            } className={
                              loan.status === 'settled' ? 'bg-green-500' : 
                              loan.status === 'renewed' ? 'bg-purple-500' : ''
                            }>
                              {loan.status}
                            </Badge>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div className="space-y-1">
                            <p className="text-sm text-muted-foreground">Principal</p>
                            <p className="font-semibold">{formatCurrency(loan.principalAmount)}</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-sm text-muted-foreground">Interest</p>
                            <p className="font-semibold text-red-500">{formatCurrency(loan.interestAmount)}</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-sm text-muted-foreground">Paid</p>
                            <p className="font-semibold text-green-600">{formatCurrency(loan.totalPaid)}</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-sm text-muted-foreground">Remaining</p>
                            <p className="font-semibold text-amber-500">{formatCurrency(loan.remainingBalance)}</p>
                          </div>
                        </div>
                        <Progress value={progress} className="h-2" />
                        <p className="text-xs text-center text-muted-foreground">
                          {progress.toFixed(1)}% paid • {formatCurrency(loan.paymentPerSchedule)} per {loan.paymentFrequency}
                        </p>

                        {/* Action Buttons */}
                        {loan.status === 'active' && (
                          <div className="flex flex-wrap gap-2 pt-4 border-t">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="text-green-600 hover:text-green-700 hover:bg-green-50"
                              onClick={() => {
                                setSelectedLoanForAction(loan);
                                setSettleDialogOpen(true);
                              }}
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Mark as Done
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="text-purple-600 hover:text-purple-700 hover:bg-purple-50"
                              onClick={() => {
                                setSelectedLoanForAction(loan);
                                setRenewDialogOpen(true);
                              }}
                            >
                              <RefreshCw className="h-4 w-4 mr-1" />
                              Renew
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={() => {
                                setItemToDelete({ type: 'loan', id: loan.id });
                                setDeleteConfirmOpen(true);
                              }}
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Delete
                            </Button>
                          </div>
                        )}

                        {loan.status !== 'active' && (
                          <div className="flex flex-wrap gap-2 pt-4 border-t">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={() => {
                                setItemToDelete({ type: 'loan', id: loan.id });
                                setDeleteConfirmOpen(true);
                              }}
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Delete
                            </Button>
                          </div>
                        )}

                        {/* Payment Records */}
                        <div className="pt-4 border-t">
                          <h4 className="font-medium mb-3">Payment Records</h4>
                          <ScrollArea className="h-[200px]">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Scheduled</TableHead>
                                  <TableHead>Amount</TableHead>
                                  <TableHead>Status</TableHead>
                                  <TableHead>Note</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {loanPayments.map(payment => (
                                  <TableRow key={payment.id}>
                                    <TableCell className="text-sm">
                                      {formatDate(payment.scheduledDate)}
                                    </TableCell>
                                    <TableCell className="font-medium">
                                      {formatCurrency(payment.amount)}
                                    </TableCell>
                                    <TableCell>
                                      {payment.status === 'paid' ? (
                                        <Badge className="bg-green-500"><CheckCircle className="h-3 w-3 mr-1" />Paid</Badge>
                                      ) : payment.status === 'missed' ? (
                                        <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Missed</Badge>
                                      ) : (
                                        <Badge variant="secondary"><Clock className="h-3 w-3 mr-1" />Pending</Badge>
                                      )}
                                    </TableCell>
                                    <TableCell className="text-sm text-muted-foreground truncate max-w-[100px]">
                                      {payment.note || '-'}
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </ScrollArea>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* CALENDAR */}
          <TabsContent value="calendar" className="space-y-6">
            {customerLoans.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <CalendarIcon className="h-16 w-16 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Calendar to Show</h3>
                  <p className="text-muted-foreground text-center mb-4">
                    Create a loan first to see the payment calendar
                  </p>
                  <Button onClick={() => setLoanDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Loan
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6 lg:grid-cols-3">
                <Card className="lg:col-span-1">
                  <CardHeader>
                    <CardTitle className="text-lg">Select Loan</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {customerLoans.map(loan => {
                      const isSelected = selectedCalendarLoanId === loan.id || (!selectedCalendarLoanId && customerLoans[0]?.id === loan.id);
                      return (
                        <div
                          key={loan.id}
                          className={`p-3 border rounded-lg cursor-pointer transition-all ${
                            isSelected 
                              ? 'border-primary bg-primary/10 ring-2 ring-primary/20' 
                              : 'hover:bg-muted/50'
                          }`}
                          onClick={() => setSelectedCalendarLoanId(loan.id)}
                        >
                          <div className="flex justify-between items-center">
                            <div>
                              <p className="font-medium">{formatCurrency(loan.totalPayable)}</p>
                              <p className="text-xs text-muted-foreground">{loan.paymentFrequency} payments</p>
                            </div>
                            <Badge variant={loan.status === 'completed' || loan.status === 'settled' ? 'default' : 'secondary'}>
                              {loan.status}
                            </Badge>
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>

                <Card className="lg:col-span-2">
                  <CardHeader>
                    <CardTitle className="text-lg">Payment Calendar</CardTitle>
                    <CardDescription>Click on a payment date to mark as paid or edit</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {(() => {
                      const selectedLoan = customerLoans.find(l => l.id === selectedCalendarLoanId) || customerLoans[0];
                      if (!selectedLoan) return null;
                      return (
                        <PaymentCalendar
                          loan={selectedLoan}
                          payments={customerPayments.filter(p => p.loanId === selectedLoan.id)}
                          onPaymentUpdate={handleUpdatePayment}
                        />
                      );
                    })()}
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>

          {/* SAVINGS */}
          <TabsContent value="savings" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="border-green-200 bg-gradient-to-br from-green-50 to-emerald-50 dark:border-green-900 dark:from-green-950/50 dark:to-emerald-950/50">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-green-700 dark:text-green-400">
                      <PiggyBank className="h-5 w-5" />
                      Savings Goal
                    </CardTitle>
                    <Dialog open={goalDialogOpen} onOpenChange={setGoalDialogOpen}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm">
                          {customerSavingsGoal ? 'Edit Goal' : 'Set Goal'}
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Savings Goal</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="goalName">Goal Name</Label>
                            <Input id="goalName" defaultValue={customerSavingsGoal?.name || ''} placeholder="e.g., Emergency Fund" />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="targetAmount">Target Amount (₱)</Label>
                            <Input id="targetAmount" type="number" defaultValue={customerSavingsGoal?.targetAmount || ''} placeholder="e.g., 50000" />
                          </div>
                          <Button className="w-full" onClick={() => {
                            const name = (document.getElementById('goalName') as HTMLInputElement).value;
                            const target = parseFloat((document.getElementById('targetAmount') as HTMLInputElement).value);
                            if (name && target > 0 && selectedCustomerId) {
                              const now = new Date().toISOString();
                              const goal: SavingsGoal = {
                                id: customerSavingsGoal?.id || generateId(),
                                customerId: selectedCustomerId,
                                name,
                                targetAmount: target,
                                currentAmount: customerSavingsTotal,
                                deadline: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
                                createdAt: customerSavingsGoal?.createdAt || now,
                                updatedAt: now,
                              };
                              setSavingsGoals(prev => {
                                const filtered = prev.filter(g => g.customerId !== selectedCustomerId);
                                return [...filtered, goal];
                              });
                              setGoalDialogOpen(false);
                            }
                          }}>
                            Save Goal
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardHeader>
                <CardContent>
                  {customerSavingsGoal ? (
                    <div className="space-y-4">
                      <div className="flex justify-between items-end">
                        <div>
                          <p className="text-sm text-muted-foreground">{customerSavingsGoal.name}</p>
                          <p className="text-3xl font-bold text-green-600">{formatCurrency(customerSavingsTotal)}</p>
                        </div>
                        <p className="text-sm text-muted-foreground">of {formatCurrency(customerSavingsGoal.targetAmount)}</p>
                      </div>
                      <Progress value={(customerSavingsTotal / customerSavingsGoal.targetAmount) * 100} className="h-4" />
                    </div>
                  ) : (
                    <p className="text-center text-muted-foreground py-4">Set a savings goal to track progress</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">Add Savings</CardTitle>
                    <Dialog open={savingsDialogOpen} onOpenChange={setSavingsDialogOpen}>
                      <DialogTrigger asChild>
                        <Button size="sm" className="bg-green-600 hover:bg-green-700">
                          <Plus className="h-4 w-4 mr-1" />
                          Add Entry
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Add Savings Entry</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="savingsAmount">Amount (₱)</Label>
                            <Input id="savingsAmount" type="number" placeholder="e.g., 500" />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="savingsNote">Note</Label>
                            <Input id="savingsNote" placeholder="e.g., Weekly savings" />
                          </div>
                          <Button className="w-full bg-green-600 hover:bg-green-700" onClick={() => {
                            const amount = parseFloat((document.getElementById('savingsAmount') as HTMLInputElement).value);
                            const note = (document.getElementById('savingsNote') as HTMLInputElement).value;
                            if (amount > 0) handleAddSavings(amount, note);
                          }}>
                            Add Savings
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardHeader>
                <CardContent>
                  {customerSavings.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">No savings entries yet</p>
                  ) : (
                    <ScrollArea className="h-[250px]">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Amount</TableHead>
                            <TableHead>Note</TableHead>
                            <TableHead></TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {customerSavings.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(entry => (
                            <TableRow key={entry.id}>
                              <TableCell className="text-sm">{formatDate(entry.date)}</TableCell>
                              <TableCell className="font-medium text-green-600">+{formatCurrency(entry.amount)}</TableCell>
                              <TableCell className="text-sm text-muted-foreground truncate max-w-[100px]">{entry.note || '-'}</TableCell>
                              <TableCell>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500" onClick={() => handleDeleteSavings(entry.id)}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* COMPUTE */}
          <TabsContent value="compute" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-violet-50 dark:border-purple-900 dark:from-purple-950/50 dark:to-violet-950/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-purple-700 dark:text-purple-400">
                    <Calculator className="h-5 w-5" />
                    Interest Calculator
                  </CardTitle>
                  <CardDescription>Quick interest computation (optional tool)</CardDescription>
                </CardHeader>
                <CardContent>
                  <InterestCalculator />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Quick Reference</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {[
                      { rate: '5%', desc: 'Low interest rate' },
                      { rate: '10%', desc: 'Standard rate' },
                      { rate: '15%', desc: 'Moderate rate' },
                      { rate: '20%', desc: 'Common "5-6" equivalent' },
                      { rate: '25%', desc: 'Higher rate' },
                      { rate: '30%', desc: 'High interest' },
                    ].map((item) => (
                      <div key={item.rate} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                        <span className="font-semibold text-purple-600">{item.rate}</span>
                        <span className="text-sm text-muted-foreground">{item.desc}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Edit Customer Dialog */}
      <Dialog open={customerDialogOpen} onOpenChange={(open) => {
        setCustomerDialogOpen(open);
        if (!open) setEditCustomer(null);
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editCustomer ? 'Edit Customer' : 'New Customer'}</DialogTitle>
          </DialogHeader>
          <CustomerForm
            initialData={editCustomer || undefined}
            onSubmit={editCustomer ? handleUpdateCustomer : handleCreateCustomer}
            onCancel={() => {
              setCustomerDialogOpen(false);
              setEditCustomer(null);
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              {itemToDelete?.type === 'customer' 
                ? 'This will permanently delete this customer and all their loans, payments, and savings.'
                : itemToDelete?.type === 'loan'
                ? 'This will permanently delete this loan and all its payment records.'
                : 'This will permanently delete this savings entry.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={() => {
              if (itemToDelete?.type === 'customer') {
                handleDeleteCustomer(itemToDelete.id);
              } else if (itemToDelete?.type === 'loan') {
                handleDeleteLoan(itemToDelete.id);
              } else if (itemToDelete?.type === 'savings') {
                handleDeleteSavings(itemToDelete.id);
              }
              setDeleteConfirmOpen(false);
              setItemToDelete(null);
            }}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Settle Loan Dialog */}
      <Dialog open={settleDialogOpen} onOpenChange={setSettleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark Loan as Done</DialogTitle>
            <DialogDescription>
              This will mark the loan as settled/completed even if not fully paid. The remaining balance will be forgiven.
            </DialogDescription>
          </DialogHeader>
          {selectedLoanForAction && (
            <div className="space-y-4">
              <div className="p-4 bg-muted rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Payable:</span>
                  <span className="font-semibold">{formatCurrency(selectedLoanForAction.totalPayable)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Paid:</span>
                  <span className="font-semibold text-green-600">{formatCurrency(selectedLoanForAction.totalPaid)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Remaining:</span>
                  <span className="font-semibold text-amber-500">{formatCurrency(selectedLoanForAction.remainingBalance)}</span>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="settleNote">Note (optional)</Label>
                <Textarea
                  id="settleNote"
                  placeholder="e.g., Customer paid in full, early settlement discount given, etc."
                />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setSettleDialogOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button 
                  className="flex-1 bg-green-600 hover:bg-green-700"
                  onClick={() => {
                    const note = (document.getElementById('settleNote') as HTMLTextAreaElement)?.value;
                    handleSettleLoan(selectedLoanForAction.id, note);
                    setSettleDialogOpen(false);
                    setSelectedLoanForAction(null);
                  }}
                >
                  <CheckCircle className="h-4 w-4 mr-1" />
                  Mark as Done
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Renew Loan Dialog */}
      <Dialog open={renewDialogOpen} onOpenChange={setRenewDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5 text-purple-600" />
              Renew Loan
            </DialogTitle>
            <DialogDescription>
              Create a new loan based on the remaining balance. The original loan will be marked as "renewed".
            </DialogDescription>
          </DialogHeader>
          {selectedLoanForAction && (
            <RenewLoanForm 
              originalLoan={selectedLoanForAction}
              onRenew={handleRenewLoan}
              onCancel={() => {
                setRenewDialogOpen(false);
                setSelectedLoanForAction(null);
              }}
              onSuccess={() => {
                setRenewDialogOpen(false);
                setSelectedLoanForAction(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Settings Dialog */}
      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        pinEnabled={pinEnabled}
        setPinEnabled={setPinEnabled}
        storedPin={storedPin}
        setStoredPin={setStoredPin}
      />

      <footer className="border-t py-4 mt-auto pb-[env(safe-area-inset-bottom)]">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>Customer data is stored locally in your browser</p>
        </div>
      </footer>
    </div>
  );
}
