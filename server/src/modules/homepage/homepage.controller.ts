import { Controller, Get, Header } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { HomepageService } from './homepage.service';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('homepage')
@Controller('homepage')
export class HomepageController {
  constructor(private readonly homepageService: HomepageService) {}

  @Get()
  @Public()
  @Header('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=59')
  @ApiOperation({ summary: 'Get all data required for the homepage' })
  @ApiResponse({ status: 200, description: 'Homepage data' })
  getHomepageData() {
    return this.homepageService.getHomepageData();
  }
}
