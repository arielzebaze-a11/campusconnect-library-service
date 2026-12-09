import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { ResourceCategory, ResourceType } from '@prisma/client';

export class CreateResourceDto {
  @IsString()
  @IsNotEmpty()
  isbnOrCode: string;

  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  author: string;

  @IsEnum(ResourceCategory)
  @IsOptional()
  category?: ResourceCategory = ResourceCategory.BOOK;

  @IsEnum(ResourceType)
  @IsOptional()
  resourceType?: ResourceType = ResourceType.PHYSICAL;

  @IsString()
  @IsOptional()
  digitalUrl?: string;

  @IsInt()
  @Min(1)
  @IsOptional()
  totalCopies?: number = 1;
}

export class CreateLoanDto {
  @IsInt()
  resourceId: number;

  @IsString()
  @IsNotEmpty()
  userId: string;

  @IsString()
  @IsNotEmpty()
  userRole: string; // STUDENT or LECTURER

  @IsString()
  @IsOptional()
  studentMatricule?: string;
}
