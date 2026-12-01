import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBody } from '@nestjs/swagger';
import { EmailService } from './email.service';

@ApiTags('Email (Test)')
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
