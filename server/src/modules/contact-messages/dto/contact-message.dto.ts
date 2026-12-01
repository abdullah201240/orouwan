import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsEmail,
  IsOptional,
  IsEnum,
  IsInt,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ContactStatus } from '../../../../generated/prisma/enums';

export { ContactStatus };

export enum ContactSortField {
  createdAt = 'createdAt',
  updatedAt = 'updatedAt',
  name = 'name',
  email = 'email',
}

export enum SortOrder {
  asc = 'asc',
  desc = 'desc',
}

export class CreateContactMessageDto {
  @ApiProperty({ example: 'John Doe' })
  @IsString()
  name!: string;

  @ApiProperty({ example: 'john@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Order Inquiry' })
  @IsString()
  subject!: string;

  @ApiProperty({ example: 'I have a question about my order...' })
  @IsString()
  message!: string;
}

export class UpdateContactMessageDto {
  @ApiPropertyOptional({ enum: ContactStatus })
  @IsOptional()
  @IsEnum(ContactStatus)
  status?: ContactStatus;
}

export class ContactMessageQueryDto {
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ example: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number;

  @ApiPropertyOptional({ enum: ContactStatus })
  @IsOptional()
  @IsEnum(ContactStatus)
  status?: ContactStatus;

  @ApiPropertyOptional({ example: 'john@example.com' })
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional({ example: '' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: ContactSortField, default: 'createdAt' })
  @IsOptional()
  @IsEnum(ContactSortField)
  sortBy?: ContactSortField;

  @ApiPropertyOptional({ enum: SortOrder, default: 'desc' })
  @IsOptional()
  @IsEnum(SortOrder)
  sortOrder?: SortOrder;
}
