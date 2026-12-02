import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { EmailService } from './email.service';
import {
  EmailType,
  OrderEmailData,
  PasswordResetEmailData,
  EmployeeWelcomeEmailData,
  AbandonedCartEmailData,
  LowStockAlertData,
  FirstOrderCouponEmailData,
  GuestAccountInvitationEmailData,
} from './email.interface';

@Processor('email-queue')
export class EmailQueueProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailQueueProcessor.name);

  constructor(private readonly emailService: EmailService) {
    super();
    this.logger.log(
      '🚀 EmailQueueProcessor initialized and ready to process jobs',
    );
  }

  async process(job: Job, token?: string): Promise<any> {
    const { name, data } = job;
    this.logger.log(`📬 Processing job: ${name} (ID: ${job.id})`);

    try {
      switch (name) {
        case 'order-confirmation': {
          this.logger.log(
            `📧 Processing order confirmation email for job ${job.id}`,
          );
          const sent = await this.emailService.sendOrderConfirmation(
            (data as { data: OrderEmailData }).data,
          );
          if (!sent) throw new Error('Order confirmation email delivery failed');
          this.logger.log(`✅ Order confirmation email sent successfully`);
          break;
        }

        case 'order-status': {
          const orderStatusData = data as {
            data: OrderEmailData;
            status: EmailType;
          };
          this.logger.log(
            `📧 Processing order status email: ${orderStatusData.status}`,
          );
          const sent = await this.emailService.sendOrderStatusUpdate(
            orderStatusData.data,
            orderStatusData.status,
          );
          if (!sent) {
            throw new Error(
              `Order status email delivery failed: ${orderStatusData.status}`,
            );
          }
          this.logger.log(
            `✅ Order status email sent: ${orderStatusData.status}`,
          );
          break;
        }

        case 'password-reset': {
          this.logger.log(
            `📧 Processing password reset email for: ${data?.data?.email || 'unknown'}`,
          );
          const sent = await this.emailService.sendPasswordReset(
            (data as { data: PasswordResetEmailData }).data,
          );
          if (!sent) throw new Error('Password reset email delivery failed');
          this.logger.log(`✅ Password reset email sent successfully`);
          break;
        }

        case 'employee-welcome': {
          this.logger.log(`📧 Processing employee welcome email`);
          const sent = await this.emailService.sendEmployeeWelcome(
            (data as { data: EmployeeWelcomeEmailData }).data,
          );
          if (!sent) throw new Error('Employee welcome email delivery failed');
          this.logger.log(`✅ Employee welcome email sent`);
          break;
        }

        case 'abandoned-cart': {
          this.logger.log(`📧 Processing abandoned cart email`);
          const sent = await this.emailService.sendAbandonedCart(
            (data as { data: AbandonedCartEmailData }).data,
          );
          if (!sent) throw new Error('Abandoned cart email delivery failed');
          this.logger.log(`✅ Abandoned cart email sent`);
          break;
        }

        case 'low-stock-alert': {
          this.logger.log(`📧 Processing low stock alert`);
          const lowStockData = data as {
            data: LowStockAlertData;
            adminEmail: string;
          };
          const sent = await this.emailService.sendLowStockAlert(
            lowStockData.adminEmail,
            lowStockData.data,
          );
          if (!sent) throw new Error('Low stock alert email delivery failed');
          this.logger.log(`✅ Low stock alert sent`);
          break;
        }

        case 'admin-notification': {
          const adminData = data as {
            subject: string;
            content: string;
            adminEmails: string[];
          };
          const adminEmails =
            adminData.adminEmails ||
            process.env.ADMIN_EMAILS?.split(',').map((e) => e.trim()) ||
            [];

          if (adminEmails.length === 0) {
            this.logger.warn('⚠️ No admin emails configured in ADMIN_EMAILS');
            return;
          }

          let anyFailed = false;
          for (const adminEmail of adminEmails) {
            const sent = await this.emailService.sendAdminNotification({
              adminEmails: [adminEmail],
              subject: adminData.subject,
              content: adminData.content,
            });
            if (!sent) anyFailed = true;
          }
          if (anyFailed) {
            throw new Error('One or more admin notification emails failed');
          }

          this.logger.log(
            `✅ Admin notification sent to ${adminEmails.length} admin(s)`,
          );
          break;
        }

        case 'first-order-coupon': {
          this.logger.log(`📧 Processing first-order coupon email`);
          const couponData = data as { data: FirstOrderCouponEmailData };
          const sent = await this.emailService.sendFirstOrderCoupon(
            couponData.data,
          );
          if (!sent) throw new Error('First-order coupon email delivery failed');
          this.logger.log(`✅ First-order coupon email sent successfully`);
          break;
        }

        case 'guest-account-invitation': {
          this.logger.log(`📧 Processing guest account invitation email`);
          const invitationData = data as {
            data: GuestAccountInvitationEmailData;
          };
          const sent = await this.emailService.sendGuestAccountInvitation(
            invitationData.data,
          );
          if (!sent) {
            throw new Error('Guest account invitation email delivery failed');
          }
          this.logger.log(
            `✅ Guest account invitation email sent successfully`,
          );
          break;
        }

        default:
          this.logger.warn(`⚠️ Unknown job type: ${name}`);
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`❌ Failed to process job ${name}: ${errorMessage}`);
      throw error;
    }
  }
}
