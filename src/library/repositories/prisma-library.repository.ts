import { Injectable } from '@nestjs/common';
import { CopyState, LoanStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ILibraryRepository } from '../interfaces/library.interfaces';

@Injectable()
export class PrismaLibraryRepository implements ILibraryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findResources(query?: string) {
    return this.prisma.resourceItem.findMany({
      where: query
        ? {
            OR: [
              { title: { contains: query, mode: 'insensitive' } },
              { author: { contains: query, mode: 'insensitive' } },
              { isbnOrCode: { contains: query, mode: 'insensitive' } },
            ],
          }
        : undefined,
      include: { copies: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createResourceWithCopies(data: any) {
    const total = data.resourceType === 'DIGITAL' ? 0 : data.totalCopies || 1;
    const copiesCreate = Array.from({ length: total }).map((_, idx) => ({
      barcode: `${data.isbnOrCode}-COPY-${idx + 1}`,
      state: CopyState.AVAILABLE,
    }));

    return this.prisma.resourceItem.create({
      data: {
        isbnOrCode: data.isbnOrCode,
        title: data.title,
        author: data.author,
        category: data.category,
        resourceType: data.resourceType,
        digitalUrl: data.digitalUrl,
        totalCopies: total,
        availableCopies: total,
        copies: { create: copiesCreate },
      },
      include: { copies: true },
    });
  }

  async findAvailableCopy(resourceId: number) {
    return this.prisma.bookCopy.findFirst({
      where: { resourceId, state: CopyState.AVAILABLE },
    });
  }

  async countActiveLoansByUser(userId: string) {
    return this.prisma.loan.count({
      where: {
        userId,
        status: { in: [LoanStatus.ACTIVE, LoanStatus.OVERDUE, LoanStatus.RESERVED] },
      },
    });
  }

  async createLoanTransaction(copyId: number, resourceId: number, loanData: any) {
    return this.prisma.$transaction(async (tx) => {
      await tx.bookCopy.update({
        where: { id: copyId },
        data: { state: CopyState.BORROWED },
      });

      await tx.resourceItem.update({
        where: { id: resourceId },
        data: { availableCopies: { decrement: 1 } },
      });

      return tx.loan.create({
        data: {
          copyId,
          userId: loanData.userId,
          studentMatricule: loanData.studentMatricule,
          userRole: loanData.userRole,
          dueDate: loanData.dueDate,
          status: LoanStatus.ACTIVE,
        },
        include: { copy: { include: { resource: true } } },
      });
    });
  }

  async findLoanById(loanId: number) {
    return this.prisma.loan.findUnique({
      where: { id: loanId },
      include: { copy: { include: { resource: true } } },
    });
  }

  async findAllLoans() {
    return this.prisma.loan.findMany({
      include: { copy: { include: { resource: true } } },
      orderBy: { borrowedAt: 'desc' },
    });
  }

  async findLoansByUser(userId: string) {
    return this.prisma.loan.findMany({
      where: { userId },
      include: { copy: { include: { resource: true } } },
      orderBy: { borrowedAt: 'desc' },
    });
  }

  async updateLoanDueDate(loanId: number, newDueDate: Date) {
    return this.prisma.loan.update({
      where: { id: loanId },
      data: { dueDate: newDueDate },
      include: { copy: { include: { resource: true } } },
    });
  }

  async completeReturnTransaction(
    loanId: number,
    copyId: number,
    resourceId: number,
    fineAmount: number,
  ) {
    return this.prisma.$transaction(async (tx) => {
      await tx.bookCopy.update({
        where: { id: copyId },
        data: { state: CopyState.AVAILABLE },
      });

      await tx.resourceItem.update({
        where: { id: resourceId },
        data: { availableCopies: { increment: 1 } },
      });

      return tx.loan.update({
        where: { id: loanId },
        data: {
          returnedAt: new Date(),
          fineAmount,
          status: LoanStatus.CLOSED,
        },
      });
    });
  }

  async updateCopyState(copyId: number, state: CopyState) {
    return this.prisma.bookCopy.update({
      where: { id: copyId },
      data: { state },
    });
  }

  async findOverdueActiveLoans(now: Date) {
    return this.prisma.loan.findMany({
      where: {
        status: LoanStatus.ACTIVE,
        dueDate: { lt: now },
      },
      include: { copy: { include: { resource: true } } },
    });
  }

  async markLoanOverdue(loanId: number, copyId: number, studentMatricule?: string) {
    return this.prisma.$transaction(async (tx) => {
      await tx.bookCopy.update({
        where: { id: copyId },
        data: { state: CopyState.OVERDUE },
      });

      if (studentMatricule) {
        await tx.clearanceRecord.upsert({
          where: { studentMatricule },
          update: {
            isCleared: false,
            blockingReason: `Overdue library loan #${loanId}`,
          },
          create: {
            studentMatricule,
            isCleared: false,
            blockingReason: `Overdue library loan #${loanId}`,
          },
        });
      }

      return tx.loan.update({
        where: { id: loanId },
        data: { status: LoanStatus.OVERDUE },
      });
    });
  }

  async getClearance(studentMatricule: string) {
    return this.prisma.clearanceRecord.findUnique({
      where: { studentMatricule },
    });
  }

  async upsertClearance(studentMatricule: string, isCleared: boolean, reason?: string) {
    return this.prisma.clearanceRecord.upsert({
      where: { studentMatricule },
      update: { isCleared, blockingReason: reason || null },
      create: { studentMatricule, isCleared, blockingReason: reason || null },
    });
  }
}
