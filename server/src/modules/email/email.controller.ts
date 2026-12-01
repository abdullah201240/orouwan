import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { EmailService } from './email.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Email (Test)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('email')
export class EmailController {
  constructor(private readonly emailService: EmailService) {}

  @Post('test')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send test email' })
  @ApiBody({
    schema: {
      properties: { to: { type: 'string', example: 'test@email.com' } },
    },
  })
  async sendTestEmail(@Body() body: { to: string }) {
    const success = await this.emailService.sendTestEmail(body.to);

    if (success) {
      return { message: 'Test email sent successfully', to: body.to };
    }

    return { message: 'Failed to send test email - check logs', to: body.to };
  }
}
