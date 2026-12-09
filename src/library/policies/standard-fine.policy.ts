import { Injectable } from '@nestjs/common';
import { IFinePolicy } from '../interfaces/library.interfaces';

@Injectable()
export class StandardFinePolicy implements IFinePolicy {
  private readonly DAILY_RATE_FCFA = 250;

  calculateFine(dueDate: Date, returnDate: Date): number {
    if (returnDate <= dueDate) {
      return 0;
    }
    const diffMs = returnDate.getTime() - dueDate.getTime();
    const daysLate = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    return daysLate * this.DAILY_RATE_FCFA;
  }
}
