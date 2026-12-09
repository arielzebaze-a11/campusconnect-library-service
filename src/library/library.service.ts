import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { CopyState, LoanStatus } from '@prisma/client';
import axios from 'axios';
import {
  ICatalogReader,
  IFinePolicy,
  ILibraryRepository,
  ILoanManager,
  ILoanPolicy,
} from './interfaces/library.interfaces';
import { StudentLoanPolicy } from './policies/student-loan.policy';
import { LecturerLoanPolicy } from './policies/lecturer-loan.policy';
import { CopyStateMachine } from './state/copy-state.machine';
import { CreateLoanDto, CreateResourceDto } from './dto/library.dto';
import { RabbitMqPublisher } from '../messaging/rabbitmq.publisher';

@Injectable()
export class LibraryService implements ICatalogReader, ILoanManager {
  constructor(
    @Inject('ILibraryRepository') private readonly repo: ILibraryRepository,
    @Inject('IFinePolicy') private readonly finePolicy: IFinePolicy,
    private readonly studentPolicy: StudentLoanPolicy,
    private readonly lecturerPolicy: LecturerLoanPolicy,
    private readonly publisher: RabbitMqPublisher,
  ) {}

  private resolveLoanPolicy(role: string): ILoanPolicy {
    return role?.toUpperCase() === 'LECTURER'
      ? this.lecturerPolicy
      : this.studentPolicy;
  }

  async searchResources(query?: string) {
    return this.repo.findResources(query);
  }

  async addResource(dto: CreateResourceDto) {
    return this.repo.createResourceWithCopies(dto);
  }

  async getAllLoans() {
    return this.repo.findAllLoans();
  }

  async getUserLoans(userId: string) {
    return this.repo.findLoansByUser(userId);
  }

  async borrowResource(dto: CreateLoanDto) {
    const role = dto.userRole.toUpperCase();

    if (role === 'STUDENT' && dto.studentMatricule) {
      const clearance = await this.repo.getClearance(dto.studentMatricule);
      if (clearance && !clearance.isCleared) {
        throw new ForbiddenException(
          `Quitus bloqué pour ${dto.studentMatricule} : ${clearance.blockingReason}`,
        );
      }

      try {
        const studentUrl = process.env.STUDENT_SERVICE_URL || 'http://student-service:8002';
        await axios.get(`${studentUrl}/students/matricule/${dto.studentMatricule}`, {
          timeout: 2500,
        });
      } catch (err) {
        if (err.response?.status === 404) {
          throw new NotFoundException(`Étudiant ${dto.studentMatricule} introuvable.`);
        }
      }
    }

    const policy = this.resolveLoanPolicy(role);
    const activeLoans = await this.repo.countActiveLoansByUser(dto.userId);
    if (activeLoans >= policy.getMaxConcurrentLoans()) {
      throw new BadRequestException(
        `Quota atteint : maximum ${policy.getMaxConcurrentLoans()} emprunt(s) simultané(s) pour le rôle ${role}.`,
      );
    }

    const availableCopy = await this.repo.findAvailableCopy(dto.resourceId);
    if (!availableCopy) {
      throw new BadRequestException('Aucun exemplaire physique disponible actuellement.');
    }

    CopyStateMachine.assertTransition(availableCopy.state, CopyState.BORROWED);

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + policy.getLoanDurationDays());

    return this.repo.createLoanTransaction(availableCopy.id, dto.resourceId, {
      userId: dto.userId,
      studentMatricule: dto.studentMatricule,
      userRole: role,
      dueDate,
    });
  }

  async renewLoan(loanId: number) {
    const loan = await this.repo.findLoanById(loanId);
    if (!loan) {
      throw new NotFoundException(`Emprunt #${loanId} introuvable.`);
    }
    if (loan.status !== LoanStatus.ACTIVE) {
      throw new BadRequestException(`Seul un emprunt actif (non en retard) peut être prolongé.`);
    }
    if (new Date() > new Date(loan.dueDate)) {
      throw new BadRequestException(`Impossible de prolonger un prêt déjà expiré.`);
    }

    const extendedDate = new Date(loan.dueDate);
    extendedDate.setDate(extendedDate.getDate() + 7);
    return this.repo.updateLoanDueDate(loan.id, extendedDate);
  }

  async returnLoan(loanId: number) {
    const loan = await this.repo.findLoanById(loanId);
    if (!loan) {
      throw new NotFoundException(`Emprunt #${loanId} introuvable.`);
    }
    if (loan.status === LoanStatus.CLOSED) {
      throw new BadRequestException(`Emprunt #${loanId} déjà clôturé.`);
    }

    CopyStateMachine.assertTransition(loan.copy.state, CopyState.RETURNED);

    const now = new Date();
    const fineAmount = this.finePolicy.calculateFine(loan.dueDate, now);

    const closedLoan = await this.repo.completeReturnTransaction(
      loan.id,
      loan.copyId,
      loan.copy.resourceId,
      fineAmount,
    );

    if (loan.studentMatricule) {
      if (fineAmount > 0) {
        await this.repo.upsertClearance(
          loan.studentMatricule,
          false,
          `Pénalité de retard impayée : ${fineAmount} FCFA`,
        );
      } else {
        await this.repo.upsertClearance(loan.studentMatricule, true);
      }
    }

    return {
      ...closedLoan,
      finePaidOrAssessed: fineAmount,
    };
  }

  async checkClearance(studentMatricule: string) {
    const record = await this.repo.getClearance(studentMatricule);
    if (!record) {
      return {
        studentMatricule,
        isCleared: true,
        blockingReason: null,
      };
    }
    return record;
  }

  async clearStudentRecord(studentMatricule: string) {
    return this.repo.upsertClearance(studentMatricule, true);
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async detectOverdueLoans() {
    const overdueLoans = await this.repo.findOverdueActiveLoans(new Date());
    for (const loan of overdueLoans) {
      await this.repo.markLoanOverdue(loan.id, loan.copyId, loan.studentMatricule);

      await this.publisher.publish('LoanOverdueEvent', {
        loanId: loan.id,
        userId: loan.userId,
        studentMatricule: loan.studentMatricule,
        bookTitle: loan.copy.resource.title,
        dueDate: loan.dueDate,
      });

      if (loan.studentMatricule) {
        await this.publisher.publish('ClearanceBlockedEvent', {
          studentMatricule: loan.studentMatricule,
          reason: `Overdue loan #${loan.id}`,
        });
      }
    }
  }
}
