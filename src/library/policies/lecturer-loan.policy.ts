import { Injectable } from '@nestjs/common';
import { ILoanPolicy } from '../interfaces/library.interfaces';

@Injectable()
export class LecturerLoanPolicy implements ILoanPolicy {
  getMaxConcurrentLoans(): number {
    return 10;
  }

  getLoanDurationDays(): number {
    return 30;
  }
}
