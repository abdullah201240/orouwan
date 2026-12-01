import {
  IsString,
  IsOptional,
  IsEnum,
  IsNumber,
  IsInt,
  IsNotEmpty,
} from 'class-validator';

export class CreateDesignationDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsNotEmpty()
  code!: string;

  @IsInt()
  @IsNotEmpty()
  departmentId!: number;

  @IsString()
  @IsNotEmpty()
  level!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsNumber()
  @IsOptional()
  minSalary?: number;

  @IsNumber()
  @IsOptional()
  maxSalary?: number;

  @IsEnum(['active', 'inactive'])
  @IsOptional()
  status?: 'active' | 'inactive';
}

export class UpdateDesignationDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  code?: string;

  @IsInt()
  @IsOptional()
  departmentId?: number;

  @IsString()
  @IsOptional()
  level?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsEnum(['active', 'inactive'])
  @IsOptional()
  status?: 'active' | 'inactive';
}

export class DesignationQueryDto {
  @IsOptional()
  search?: string;

  @IsEnum(['active', 'inactive', 'all'])
  @IsOptional()
  status?: 'active' | 'inactive' | 'all';

  @IsInt()
  @IsOptional()
  departmentId?: number;

  @IsOptional()
  page?: number;

  @IsOptional()
  limit?: number;

  @IsEnum(['title', 'code', 'level', 'createdAt'])
  @IsOptional()
  sortBy?: 'title' | 'code' | 'level' | 'createdAt';

  @IsEnum(['asc', 'desc'])
  @IsOptional()
  sortOrder?: 'asc' | 'desc';
}
