import { Module } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { SubcategoriesService } from './subcategories.service';
import { CategoriesController } from './categories.controller';
import { SubcategoriesController } from './subcategories.controller';
import { StorageService } from '../storage/storage.service';

@Module({
  controllers: [CategoriesController, SubcategoriesController],
  providers: [CategoriesService, SubcategoriesService, StorageService],
  exports: [CategoriesService],
})
export class CategoriesModule {}
