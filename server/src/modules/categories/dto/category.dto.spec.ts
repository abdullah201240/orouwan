import { validate } from 'class-validator';
import {
  CreateCategoryDto,
  UpdateCategoryDto,
  CategoryQueryDto,
  CategoryStatus,
} from './category.dto';
import {
  CreateSubcategoryDto,
  UpdateSubcategoryDto,
  SubcategoryQueryDto,
} from './subcategory.dto';

describe('Category DTOs', () => {
  describe('CreateCategoryDto', () => {
    it('should validate a correct DTO', async () => {
      const dto = new CreateCategoryDto();
      dto.name = 'T-Shirts';
      dto.slug = 't-shirts';

      const errors = await validate(dto);
      expect(errors.length).toBe(0);
    });

    it('should fail if name is too short', async () => {
      const dto = new CreateCategoryDto();
      dto.name = 'A';
      dto.slug = 't-shirts';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should fail if name is too long', async () => {
      const dto = new CreateCategoryDto();
      dto.name = 'A'.repeat(51);
      dto.slug = 't-shirts';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should fail if slug has invalid format', async () => {
      const dto = new CreateCategoryDto();
      dto.name = 'T-Shirts';
      dto.slug = 'T Shirts!';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should fail if slug is empty', async () => {
      const dto = new CreateCategoryDto();
      dto.name = 'T-Shirts';
      dto.slug = '';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should validate with all optional fields', async () => {
      const dto = new CreateCategoryDto();
      dto.name = 'T-Shirts';
      dto.slug = 't-shirts';
      dto.description = 'Comfortable shirts';
      dto.pageTitle = 'Buy T-Shirts';
      dto.status = CategoryStatus.active;
      dto.sortOrder = 1;

      const errors = await validate(dto);
      expect(errors.length).toBe(0);
    });
  });

  describe('UpdateCategoryDto', () => {
    it('should validate partial update', async () => {
      const dto = new UpdateCategoryDto();
      dto.name = 'Updated T-Shirts';

      const errors = await validate(dto);
      expect(errors.length).toBe(0);
    });

    it('should fail if name is invalid', async () => {
      const dto = new UpdateCategoryDto();
      dto.name = 'A';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe('CategoryQueryDto', () => {
    it('should validate with default values', async () => {
      const dto = new CategoryQueryDto();
      const errors = await validate(dto);
      expect(errors.length).toBe(0);
    });

    it('should fail if page is less than 1', async () => {
      const dto = new CategoryQueryDto();
      dto.page = 0;

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should fail if limit is greater than 100', async () => {
      const dto = new CategoryQueryDto();
      dto.limit = 101;

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });
  });
});

describe('Subcategory DTOs', () => {
  describe('CreateSubcategoryDto', () => {
    it('should validate a correct DTO', async () => {
      const dto = new CreateSubcategoryDto();
      dto.name = 'Polo Shirts';
      dto.slug = 'polo-shirts';
      dto.categoryId = 1;

      const errors = await validate(dto);
      expect(errors.length).toBe(0);
    });

    it('should fail if categoryId is not a valid integer', async () => {
      const dto = new CreateSubcategoryDto();
      dto.name = 'Polo Shirts';
      dto.slug = 'polo-shirts';
      (dto as any).categoryId = 'not-a-number';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should fail if name is empty', async () => {
      const dto = new CreateSubcategoryDto();
      dto.name = '';
      dto.slug = 'polo-shirts';
      dto.categoryId = 1;

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should fail if slug has uppercase letters', async () => {
      const dto = new CreateSubcategoryDto();
      dto.name = 'Polo Shirts';
      dto.slug = 'Polo-Shirts';
      dto.categoryId = 1;

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe('UpdateSubcategoryDto', () => {
    it('should validate partial update', async () => {
      const dto = new UpdateSubcategoryDto();
      dto.name = 'Updated Polo';

      const errors = await validate(dto);
      expect(errors.length).toBe(0);
    });
  });

  describe('SubcategoryQueryDto', () => {
    it('should validate with default values', async () => {
      const dto = new SubcategoryQueryDto();
      const errors = await validate(dto);
      expect(errors.length).toBe(0);
    });

    it('should validate with categoryId filter', async () => {
      const dto = new SubcategoryQueryDto();
      dto.categoryId = 1;

      const errors = await validate(dto);
      expect(errors.length).toBe(0);
    });

    it('should fail if categoryId is not a valid integer', async () => {
      const dto = new SubcategoryQueryDto();
      (dto as any).categoryId = 'not-a-number';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });
  });
});
