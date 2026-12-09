import { CopyState } from '@prisma/client';

export interface ILoanPolicy {
  getMaxConcurrentLoans(): number;
  getLoanDurationDays(): number;
}

export interface IFinePolicy {
  calculateFine(dueDate: Date, returnDate: Date): number;
}

export interface ICatalogReader {
  searchResources(query?: string): Promise<any[]>;
}

export interface ILoanManager {
  borrowResource(dto: any): Promise<any>;
  returnLoan(loanId: number): Promise<any>;
  renewLoan(loanId: number): Promise<any>;
  getAllLoans(): Promise<any[]>;
  getUserLoans(userId: string): Promise<any[]>;
  checkClearance(studentMatricule: string): Promise<any>;
  clearStudentRecord(studentMatricule: string): Promise<any>;
}

export interface ILibraryRepository {
  findResources(query?: string): Promise<any[]>;
  createResourceWithCopies(data: any): Promise<any>;
  findAvailableCopy(resourceId: number): Promise<any>;
  countActiveLoansByUser(userId: string): Promise<number>;
  createLoanTransaction(copyId: number, resourceId: number, loanData: any): Promise<any>;
  findLoanById(loanId: number): Promise<any>;
  findAllLoans(): Promise<any[]>;
  findLoansByUser(userId: string): Promise<any[]>;
  updateLoanDueDate(loanId: number, newDueDate: Date): Promise<any>;
  completeReturnTransaction(loanId: number, copyId: number, resourceId: number, fineAmount: number): Promise<any>;
  updateCopyState(copyId: number, state: CopyState): Promise<any>;
  findOverdueActiveLoans(now: Date): Promise<any[]>;
  markLoanOverdue(loanId: number, copyId: number, studentMatricule?: string): Promise<any>;
  getClearance(studentMatricule: string): Promise<any>;
  upsertClearance(studentMatricule: string, isCleared: boolean, reason?: string): Promise<any>;
}
