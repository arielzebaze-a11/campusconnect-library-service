import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { LibraryService } from './library.service';
import { CreateLoanDto, CreateResourceDto } from './dto/library.dto';

@Controller()
export class LibraryController {
  constructor(private readonly libraryService: LibraryService) {}

  @Get('health')
  health() {
    return { status: 'UP', service: 'LIBRARY-SERVICE' };
  }

  @Get('resources')
  getResources(@Query('q') query?: string) {
    return this.libraryService.searchResources(query);
  }

  @Post('resources')
  createResource(@Body() dto: CreateResourceDto) {
    return this.libraryService.addResource(dto);
  }

  @Get('loans')
  getAllLoans() {
    return this.libraryService.getAllLoans();
  }

  @Get('loans/user/:userId')
  getUserLoans(@Param('userId') userId: string) {
    return this.libraryService.getUserLoans(userId);
  }

  @Post('loans')
  createLoan(@Body() dto: CreateLoanDto) {
    return this.libraryService.borrowResource(dto);
  }

  @Patch('loans/:id/renew')
  renewLoan(@Param('id', ParseIntPipe) id: number) {
    return this.libraryService.renewLoan(id);
  }

  @Patch('loans/:id/return')
  returnLoan(@Param('id', ParseIntPipe) id: number) {
    return this.libraryService.returnLoan(id);
  }

  @Get('clearance/:matricule')
  getClearance(@Param('matricule') matricule: string) {
    return this.libraryService.checkClearance(matricule);
  }

  @Patch('clearance/:matricule/clear')
  clearStudent(@Param('matricule') matricule: string) {
    return this.libraryService.clearStudentRecord(matricule);
  }
}
