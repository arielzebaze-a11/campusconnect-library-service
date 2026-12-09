import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaService } from './prisma/prisma.service';
import { LibraryController } from './library/library.controller';
import { LibraryService } from './library/library.service';
import { PrismaLibraryRepository } from './library/repositories/prisma-library.repository';
import { StudentLoanPolicy } from './library/policies/student-loan.policy';
import { LecturerLoanPolicy } from './library/policies/lecturer-loan.policy';
import { StandardFinePolicy } from './library/policies/standard-fine.policy';
import { RabbitMqPublisher } from './messaging/rabbitmq.publisher';

@Module({
  imports: [ScheduleModule.forRoot()],
  controllers: [LibraryController],
  providers: [
    PrismaService,
    RabbitMqPublisher,
    StudentLoanPolicy,
    LecturerLoanPolicy,
    {
      provide: 'ILibraryRepository',
      useClass: PrismaLibraryRepository,
    },
    {
      provide: 'IFinePolicy',
      useClass: StandardFinePolicy,
    },
    LibraryService,
  ],
})
export class AppModule {}
