import { Injectable } from '@nestjs/common';
import { ILoanPolicy } from '../interfaces/library.interfaces';

@Injectable()
export class StudentLoanPolicy implements ILoanPolicy {
  getMaxConcurrentLoans(): number {
    return 3;
  }

  getLoanDurationDays(): number {
    return 14;
  }
}
