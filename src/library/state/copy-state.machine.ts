import { BadRequestException } from '@nestjs/common';
import { CopyState } from '@prisma/client';

/**
 * State Pattern: Enforces strict lifecycle transitions for physical book copies
 * AVAILABLE -> RESERVED -> BORROWED -> OVERDUE -> RETURNED -> AVAILABLE
 */
export class CopyStateMachine {
  private static readonly ALLOWED_TRANSITIONS: Record<CopyState, CopyState[]> = {
    [CopyState.AVAILABLE]: [CopyState.RESERVED, CopyState.BORROWED],
    [CopyState.RESERVED]: [CopyState.BORROWED, CopyState.AVAILABLE],
    [CopyState.BORROWED]: [CopyState.OVERDUE, CopyState.RETURNED, CopyState.AVAILABLE],
    [CopyState.OVERDUE]: [CopyState.RETURNED, CopyState.AVAILABLE],
    [CopyState.RETURNED]: [CopyState.AVAILABLE],
  };

  static assertTransition(current: CopyState, next: CopyState): void {
    const allowed = this.ALLOWED_TRANSITIONS[current] || [];
    if (!allowed.includes(next)) {
      throw new BadRequestException(
        `Invalid copy state transition from ${current} to ${next}`,
      );
    }
  }
}
