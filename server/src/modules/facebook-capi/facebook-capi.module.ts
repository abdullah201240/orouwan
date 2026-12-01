import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FacebookCapiService } from './facebook-capi.service';

@Module({
  imports: [ConfigModule],
  providers: [FacebookCapiService],
  exports: [FacebookCapiService],
})
export class FacebookCapiModule {}
