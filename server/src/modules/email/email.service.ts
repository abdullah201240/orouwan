import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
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

interface BrevoEmailPayload {
  sender: { name: string; email: string };
  to: Array<{ email: string; name?: string }>;
  subject: string;
  htmlContent: string;
  textContent?: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly apiKey: string;
  private readonly apiUrl = 'https://api.brevo.com/v3/smtp/email';
  private readonly senderEmail: string;
  private readonly senderName: string;
  private readonly orderEmail: string;
  private readonly supportEmail: string;

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.get<string>('BREVO_API_KEY') || '';
    this.senderEmail =
      this.configService.get<string>('BREVO_SENDER_EMAIL') ||
      'noreply@orouwan.com';
    this.senderName =
      this.configService.get<string>('BREVO_SENDER_NAME') || 'Orouwan';
    this.orderEmail =
      this.configService.get<string>('BREVO_ORDER_EMAIL') || this.senderEmail;
    this.supportEmail =
      this.configService.get<string>('BREVO_SUPPORT_EMAIL') || this.senderEmail;

    if (!this.apiKey) {
      this.logger.warn(
        'Brevo API key not configured - emails will not be sent',
      );
    } else {
      this.logger.log('Email service initialized with Brevo');
    }
  }

  /**
   * Send Order Confirmation Email (when order is created)
   */
  async sendOrderConfirmation(data: OrderEmailData): Promise<boolean> {
    try {
      const payload: BrevoEmailPayload = {
        sender: { name: this.senderName, email: this.orderEmail },
        to: [{ email: data.customerEmail, name: data.customerName }],
        subject: `Order Confirmation - ${data.orderNumber}`,
        htmlContent: this.getOrderConfirmationTemplate(data),
        textContent: `Thank you for your order ${data.orderNumber}. Total: ৳${data.total.toLocaleString()}`,
      };

      await this.sendEmail(payload);
      this.logger.log(`Order confirmation sent to ${data.customerEmail}`);
      return true;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to send order confirmation: ${errorMessage}`);
      return false;
    }
  }

  /**
   * Send Order Status Update Email
   */
  async sendOrderStatusUpdate(
    data: OrderEmailData,
    status: EmailType,
  ): Promise<boolean> {
    try {
      const statusConfig = this.getStatusEmailConfig(status, data);
      const payload: BrevoEmailPayload = {
        sender: { name: this.senderName, email: this.orderEmail },
        to: [{ email: data.customerEmail, name: data.customerName }],
        subject: statusConfig.subject,
        htmlContent: statusConfig.htmlContent,
      };

      await this.sendEmail(payload);
      this.logger.log(
        `Order status email sent to ${data.customerEmail} - Status: ${status}`,
      );
      return true;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to send order status email: ${errorMessage}`);
      return false;
    }
  }

  /**
   * Send Password Reset Email
   */
  async sendPasswordReset(data: PasswordResetEmailData): Promise<boolean> {
    try {
      const payload: BrevoEmailPayload = {
        sender: { name: this.senderName, email: this.senderEmail },
        to: [{ email: data.email }],
        subject: 'Reset Your Password - Orouwan',
        htmlContent: this.getPasswordResetTemplate(data),
      };

      await this.sendEmail(payload);
      this.logger.log(`Password reset email sent to ${data.email}`);
      return true;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to send password reset email: ${errorMessage}`);
      return false;
    }
  }

  /**
   * Send Welcome Email to New Employee
   */
  async sendEmployeeWelcome(data: EmployeeWelcomeEmailData): Promise<boolean> {
    try {
      const payload: BrevoEmailPayload = {
        sender: { name: this.senderName, email: this.senderEmail },
        to: [{ email: data.email, name: data.name }],
        subject: 'Welcome to Orouwan - Your Account Details',
        htmlContent: this.getEmployeeWelcomeTemplate(data),
      };

      await this.sendEmail(payload);
      this.logger.log(`Welcome email sent to employee ${data.email}`);
      return true;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(
        `Failed to send employee welcome email: ${errorMessage}`,
      );
      return false;
    }
  }

  /**
   * Send Abandoned Cart Email
   */
  async sendAbandonedCart(data: AbandonedCartEmailData): Promise<boolean> {
    try {
      const payload: BrevoEmailPayload = {
        sender: { name: this.senderName, email: this.senderEmail },
        to: [{ email: data.email, name: data.customerName }],
        subject: `You left ${data.items.length} item(s) in your cart!`,
        htmlContent: this.getAbandonedCartTemplate(data),
      };

      await this.sendEmail(payload);
      this.logger.log(`Abandoned cart email sent to ${data.email}`);
      return true;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to send abandoned cart email: ${errorMessage}`);
      return false;
    }
  }

  /**
   * Send Low Stock Alert to Admin
   */
  async sendLowStockAlert(
    adminEmail: string,
    data: LowStockAlertData,
  ): Promise<boolean> {
    try {
      const payload: BrevoEmailPayload = {
        sender: { name: this.senderName, email: this.orderEmail },
        to: [{ email: adminEmail }],
        subject: ` Low Stock Alert: ${data.productName}`,
        htmlContent: this.getLowStockAlertTemplate(data),
      };

      await this.sendEmail(payload);
      this.logger.log(`Low stock alert sent to ${adminEmail}`);
      return true;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to send low stock alert: ${errorMessage}`);
      return false;
    }
  }

  /**
   * Send First Order Coupon Email
   */
  async sendFirstOrderCoupon(
    data: FirstOrderCouponEmailData,
  ): Promise<boolean> {
    try {
      const payload: BrevoEmailPayload = {
        sender: { name: this.senderName, email: this.senderEmail },
        to: [
          { email: data.email, name: data.customerName || 'Valued Customer' },
        ],
        subject: ' Your Exclusive First Order Discount - OROUWAN',
        htmlContent: this.getFirstOrderCouponTemplate(data),
      };

      await this.sendEmail(payload);
      this.logger.log(`First order coupon email sent to ${data.email}`);
      return true;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(
        `Failed to send first order coupon email: ${errorMessage}`,
      );
      return false;
    }
  }

  /**
   * Send Admin Notification (New Order, etc.)
   */
  async sendAdminNotification(data: {
    adminEmails: string[];
    subject: string;
    content: string;
  }): Promise<boolean> {
    try {
      for (const adminEmail of data.adminEmails) {
        const payload: BrevoEmailPayload = {
          sender: { name: this.senderName, email: this.orderEmail },
          to: [{ email: adminEmail.trim() }],
          subject: data.subject,
          htmlContent: `
            <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #000;">${data.subject}</h2>
              <p>${data.content}</p>
              <hr style="border: 1px solid #eee; margin: 20px 0;" />
              <p style="color: #666; font-size: 12px;">This is an automated notification from Orouwan Admin System</p>
            </div>
          `,
        };

        await this.sendEmail(payload);
      }

      this.logger.log(
        `Admin notification sent to ${data.adminEmails.length} admin(s)`,
      );
      return true;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to send admin notification: ${errorMessage}`);
      return false;
    }
  }

  /**
   * Send Guest Account Creation Invitation Email
   */
  async sendGuestAccountInvitation(
    data: GuestAccountInvitationEmailData,
  ): Promise<boolean> {
    try {
      const payload: BrevoEmailPayload = {
        sender: { name: this.senderName, email: this.senderEmail },
        to: [{ email: data.email, name: data.customerName }],
        subject: 'Create your Orouwan account to track orders & earn rewards!',
        htmlContent: this.getGuestAccountInvitationTemplate(data),
      };

      await this.sendEmail(payload);
      this.logger.log(`Guest account invitation email sent to ${data.email}`);
      return true;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(
        `Failed to send guest account invitation email: ${errorMessage}`,
      );
      return false;
    }
  }

  /**
   * Send Test Email
   */
  async sendTestEmail(toEmail: string): Promise<boolean> {
    try {
      const payload: BrevoEmailPayload = {
        sender: { name: this.senderName, email: this.senderEmail },
        to: [{ email: toEmail }],
        subject: 'Test Email - Orouwan Email System',
        htmlContent: `
          <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #000;"> Email System Test Successful!</h2>
            <p>This is a test email from Orouwan's email system.</p>
            <p><strong>Timestamp:</strong> ${new Date().toLocaleString()}</p>
            <hr style="border: 1px solid #eee; margin: 20px 0;" />
            <p style="color: #666; font-size: 12px;">Powered by Brevo</p>
          </div>
        `,
      };

      await this.sendEmail(payload);
      this.logger.log(`Test email sent to ${toEmail}`);
      return true;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to send test email: ${errorMessage}`);
      return false;
    }
  }

  /**
   * Core email sending method via Brevo API
   */
  private async sendEmail(payload: BrevoEmailPayload): Promise<void> {
    if (!this.apiKey) {
      this.logger.warn('Email sending skipped - Brevo API key not configured');
      return;
    }

    this.logger.debug(
      `Sending email to ${payload.to[0].email} - Subject: ${payload.subject}`,
    );
    this.logger.debug(
      `Sender: ${payload.sender.email} (${payload.sender.name})`,
    );

    const response = await fetch(this.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': this.apiKey,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      this.logger.error(`Brevo API Error - Status: ${response.status}`);
      this.logger.error(
        `Brevo API Error - Response: ${JSON.stringify(errorData)}`,
      );
      this.logger.error(
        `Brevo API Error - Payload: ${JSON.stringify({ to: payload.to, subject: payload.subject })}`,
      );
      throw new Error(
        `Brevo API error: ${response.status} - ${JSON.stringify(errorData)}`,
      );
    }

    const responseData = await response.json().catch(() => ({}));
    this.logger.log(
      `Brevo API Success - Message ID: ${responseData.messageId || 'N/A'}`,
    );
    this.logger.debug(`Brevo API Response: ${JSON.stringify(responseData)}`);
  }

  // ==================== EMAIL TEMPLATES ====================
  // (Templates remain the same - already correct in the file)

  private getOrderConfirmationTemplate(data: OrderEmailData): string {
    const itemsHtml = data.items
      .map(
        (item) => `
      <tr style="border-bottom: 1px solid #eee;">
        <td style="padding: 15px 10px;">
          <strong>${item.productName}</strong><br />
          <span style="color: #666; font-size: 14px;">${item.variantName} | Size: ${item.size} | Qty: ${item.quantity}</span>
        </td>
        <td style="padding: 15px 10px; text-align: right; font-weight: bold;">
          ৳${(item.price * item.quantity).toLocaleString()}
        </td>
      </tr>
    `,
      )
      .join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f8f9fa;">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; background: white;">
          <!-- Top Accent Bar -->
          <tr>
            <td style="height: 4px; background: #6B9E8B;"></td>
          </tr>

          <!-- Header -->
          <tr>
            <td style="padding: 40px 40px 30px 40px; text-align: center;">
              <table cellpadding="0" cellspacing="0" style="margin: 0 auto 20px auto;">
                <tr>
                  <td style="background: transparent; border-radius: 6px; padding: 20px;">
                    
                  </td>
                </tr>
              </table>
              <h1 style="color: #1a1a1a; margin: 0; font-size: 26px; font-weight: 700;">Order Confirmed!</h1>
              <p style="color: #666; margin: 12px 0 0 0; font-size: 16px;">Thank you for your purchase</p>
            </td>
          </tr>

          <!-- Greeting -->
          <tr>
            <td style="padding: 20px 40px 30px 40px;">
              <h2 style="margin: 0 0 10px 0; font-size: 20px;">Hi ${data.customerName},</h2>
              <p style="color: #555; margin: 0; line-height: 1.6;">Your order has been received and is being processed.</p>
              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 25px 0; background: #f8fafa; padding: 20px; border-radius: 6px;">
                <tr>
                  <td style="color: #555; font-size: 14px;">
                    <strong>Order Number:</strong> ${data.orderNumber}<br />
                    <strong>Order Date:</strong> ${new Date(data.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Order Items -->
          <tr>
            <td style="padding: 0 40px 30px 40px;">
              <h3 style="margin: 0 0 15px 0; font-size: 16px; font-weight: 600;">Order Details</h3>
              <table width="100%" cellpadding="0" cellspacing="0">
                ${itemsHtml}
              </table>
            </td>
          </tr>

          <!-- Pricing Summary -->
          <tr>
            <td style="padding: 0 40px 30px 40px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="background: #fafafa; padding: 25px; border-radius: 6px;">
                <tr>
                  <td style="padding: 8px 0; color: #555;">Subtotal</td>
                  <td style="text-align: right; padding: 8px 0; color: #555;">৳${data.subtotal.toLocaleString()}</td>
                </tr>
                ${
                  data.shippingCost > 0
                    ? `
                <tr>
                  <td style="padding: 8px 0; color: #555;">Shipping</td>
                  <td style="text-align: right; padding: 8px 0; color: #555;">৳${data.shippingCost.toLocaleString()}</td>
                </tr>
                `
                    : '<tr><td colspan="2" style="padding: 8px 0; color: #6B9E8B; font-weight: 500;">Free Shipping</td></tr>'
                }
                ${
                  data.discount > 0
                    ? `
                <tr>
                  <td style="padding: 8px 0; color: #6B9E8B;">Discount</td>
                  <td style="text-align: right; padding: 8px 0; color: #6B9E8B;">-৳${data.discount.toLocaleString()}</td>
                </tr>
                `
                    : ''
                }
                <tr style="border-top: 2px solid #eee; font-size: 18px; font-weight: 700;">
                  <td style="padding: 15px 0 0 0; color: #1a1a1a;">Total</td>
                  <td style="text-align: right; padding: 15px 0 0 0; color: #1a1a1a;">৳${data.total.toLocaleString()}</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Shipping Address -->
          <tr>
            <td style="padding: 0 40px 30px 40px;">
              <h3 style="margin: 0 0 15px 0; font-size: 16px; font-weight: 600;">Shipping Address</h3>
              <p style="color: #555; margin: 0; line-height: 1.7; font-size: 14px;">
                ${data.customerName}<br />
                ${data.shippingAddress.address}<br />
                ${data.shippingAddress.apartment ? data.shippingAddress.apartment + '<br />' : ''}
                Phone: ${data.customerPhone}<br />
                Email: ${data.customerEmail}
              </p>
            </td>
          </tr>

          <!-- Payment Method -->
          <tr>
            <td style="padding: 0 40px 30px 40px;">
              <h3 style="margin: 0 0 15px 0; font-size: 16px; font-weight: 600;">Payment Method</h3>
              <p style="color: #555; margin: 0; font-size: 14px;">
                ${data.paymentMethod === 'cod' ? '💵 Cash on Delivery' : '💳 Online Payment'}
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background: #fafafa; padding: 35px 40px; text-align: center; border-top: 1px solid #eee;">
              <p style="margin: 0 0 12px 0; font-size: 13px; color: #666;">Questions? Contact us at <a href="mailto:${this.supportEmail}" style="color: #6B9E8B; text-decoration: none; font-weight: 500;">${this.supportEmail}</a></p>
              <p style="margin: 0; color: #999; font-size: 11px;">© ${new Date().getFullYear()} Orouwan. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getStatusEmailConfig(
    status: EmailType,
    data: OrderEmailData,
  ): { subject: string; htmlContent: string } {
    const configs: Partial<
      Record<EmailType, { subject: string; htmlContent: string }>
    > = {
      [EmailType.ORDER_CONFIRMATION]: {
        subject: `Order Confirmation - ${data.orderNumber}`,
        htmlContent: this.getOrderConfirmationTemplate(data),
      },
      [EmailType.ORDER_CONFIRMED]: {
        subject: `Order Confirmed - ${data.orderNumber}`,
        htmlContent: this.getOrderStatusTemplate(
          data,
          'confirmed',
          'Your order has been confirmed and will be processed soon.',
        ),
      },
      [EmailType.ORDER_PROCESSING]: {
        subject: `Order Processing - ${data.orderNumber}`,
        htmlContent: this.getOrderStatusTemplate(
          data,
          'processing',
          'Your order is being prepared for shipment.',
        ),
      },
      [EmailType.ORDER_SHIPPED]: {
        subject: `Order Shipped - ${data.orderNumber}`,
        htmlContent: this.getOrderStatusTemplate(
          data,
          'shipped',
          `Your order is on its way!${data.trackingNumber ? `<br><strong>Tracking Number:</strong> ${data.trackingNumber}` : ''}`,
        ),
      },
      [EmailType.ORDER_DELIVERED]: {
        subject: `Order Delivered - ${data.orderNumber}`,
        htmlContent: this.getOrderStatusTemplate(
          data,
          'delivered',
          'Your order has been delivered successfully. Thank you for shopping with us!',
        ),
      },
      [EmailType.ORDER_CANCELLED]: {
        subject: `Order Cancelled - ${data.orderNumber}`,
        htmlContent: this.getOrderStatusTemplate(
          data,
          'cancelled',
          'Your order has been cancelled. If you have any questions, please contact us.',
        ),
      },
    };
    return configs[status]!;
  }

  private getOrderStatusTemplate(
    data: OrderEmailData,
    status: string,
    message: string,
  ): string {
    const statusColors: Record<string, string> = {
      confirmed: '#3b82f6',
      processing: '#a855f7',
      shipped: '#6366f1',
      delivered: '#22c55e',
      cancelled: '#ef4444',
    };

    const statusIcons: Record<string, string> = {
      confirmed: '✓',
      processing: '📦',
      shipped: '🚚',
      delivered: '',
      cancelled: '❌',
    };

    return `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; background: white;">
          <tr>
            <td style="background: ${statusColors[status]}; padding: 30px; text-align: center;">
              <h1 style="color: #1a1a1a; margin: 0; font-size: 26px; font-weight: 700;">${statusIcons[status]}</h1>
              <p style="color: white; margin: 10px 0 0 0; font-size: 16px; text-transform: uppercase;">Order ${status.charAt(0).toUpperCase() + status.slice(1)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding: 30px;">
              <h2 style="margin: 0 0 10px 0;">Hello ${data.customerName},</h2>
              <p style="color: #666; margin: 0 0 20px 0; line-height: 1.6;">${message}</p>
              <p style="background: #f5f5f5; padding: 15px; border-radius: 5px;">
                <strong>Order Number:</strong> ${data.orderNumber}<br />
                <strong>Total Amount:</strong> ৳${data.total.toLocaleString()}
              </p>
            </td>
          </tr>
          <tr>
            <td style="background: #f5f5f5; padding: 30px; text-align: center; border-top: 3px solid #000;">
              <p style="margin: 0 0 10px 0; font-size: 14px;">Questions? Contact us at <a href="mailto:${this.supportEmail}">${this.supportEmail}</a></p>
              <p style="margin: 0; color: #999; font-size: 12px;">© ${new Date().getFullYear()} Orouwan. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getPasswordResetTemplate(data: PasswordResetEmailData): string {
    return `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f8f9fa;">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; background: white;">
          <!-- Top Accent Bar -->
          <tr>
            <td style="height: 4px; background: #6B9E8B;"></td>
          </tr>

          <!-- Header -->
          <tr>
            <td style="padding: 40px 40px 30px 40px; text-align: center;">
              <table cellpadding="0" cellspacing="0" style="margin: 0 auto 20px auto;">
                <tr>
                  <td style="background: transparent; border-radius: 6px; padding: 20px;">
                    
                  </td>
                </tr>
              </table>
              <h1 style="color: #1a1a1a; margin: 0; font-size: 26px; font-weight: 700;">Reset Your Password</h1>
              <p style="color: #666; margin: 12px 0 0 0; font-size: 16px;">Secure your Orouwan account</p>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 20px 40px 40px 40px;">
              <h2 style="margin: 0 0 15px 0; font-size: 20px;">Hi ${data.name},</h2>
              <p style="color: #555; margin: 0 0 30px 0; line-height: 1.7;">You requested to reset your password. Click the button below to create a new password:</p>

              <!-- CTA Button -->
              <table cellpadding="0" cellspacing="0" style="margin: 35px auto;">
                <tr>
                  <td style="background: #6B9E8B; border-radius: 8px;">
                    <a href="${data.resetLink}" style="display: inline-block; padding: 16px 45px; color: white; text-decoration: none; font-weight: 600; font-size: 15px; letter-spacing: 0.5px;">
                      Reset Password 
                    </a>
                  </td>
                </tr>
              </table>

              <p style="color: #999; font-size: 12px; text-align: center; margin: 30px 0 0 0; line-height: 1.5;">
                This link will expire in ${Math.floor(data.expiresInSeconds / 3600)} hour(s).<br />
                If you didn't request this, please ignore this email.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background: #fafafa; padding: 35px 40px; text-align: center; border-top: 1px solid #eee;">
              <p style="margin: 0 0 12px 0; font-size: 13px; color: #666;">Questions? Contact us at <a href="mailto:${this.supportEmail}" style="color: #6B9E8B; text-decoration: none; font-weight: 500;">${this.supportEmail}</a></p>
              <p style="margin: 0; color: #999; font-size: 11px;">© ${new Date().getFullYear()} Orouwan. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getEmployeeWelcomeTemplate(data: EmployeeWelcomeEmailData): string {
    return `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f8f9fa;">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; background: white;">
          <!-- Top Accent Bar -->
          <tr>
            <td style="height: 4px; background: #6B9E8B;"></td>
          </tr>

          <!-- Header -->
          <tr>
            <td style="padding: 40px 40px 30px 40px; text-align: center;">
              <table cellpadding="0" cellspacing="0" style="margin: 0 auto 20px auto;">
                <tr>
                  <td style="background: transparent; border-radius: 6px; padding: 20px;">
                    
                  </td>
                </tr>
              </table>
              <h1 style="color: #1a1a1a; margin: 0; font-size: 26px; font-weight: 700;">Welcome to Orouwan!</h1>
              <p style="color: #666; margin: 12px 0 0 0; font-size: 16px;">Your employee account is ready</p>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 20px 40px 40px 40px;">
              <h2 style="margin: 0 0 15px 0; font-size: 20px;">Hi ${data.name},</h2>
              <p style="color: #555; margin: 0 0 25px 0; line-height: 1.7;">Welcome to the Orouwan team! Your employee account has been created.</p>

              <!-- Account Details Box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 25px 0; background: #f8fafa; padding: 25px; border-radius: 6px;">
                <tr>
                  <td style="color: #555; font-size: 14px; line-height: 2;">
                    <strong>Email:</strong> ${data.email}<br />
                    <strong>Temporary Password:</strong> ${data.password}<br />
                    ${data.department ? `<strong>Department:</strong> ${data.department}<br />` : ''}
                    ${data.designation ? `<strong>Designation:</strong> ${data.designation}<br />` : ''}
                  </td>
                </tr>
              </table>

              <!-- Important Note -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 25px 0; background: #fef9e7; padding: 20px; border-radius: 6px; border-left: 4px solid #f59e0b;">
                <tr>
                  <td style="color: #92400e; font-size: 14px;">
                    <strong> Important:</strong> You will be required to change your password on first login.
                  </td>
                </tr>
              </table>

              <!-- CTA Button -->
              <table cellpadding="0" cellspacing="0" style="margin: 35px auto;">
                <tr>
                  <td style="background: #6B9E8B; border-radius: 8px;">
                    <a href="${data.loginUrl}" style="display: inline-block; padding: 16px 45px; color: white; text-decoration: none; font-weight: 600; font-size: 15px; letter-spacing: 0.5px;">
                      Login to Admin Panel 
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background: #fafafa; padding: 35px 40px; text-align: center; border-top: 1px solid #eee;">
              <p style="margin: 0 0 12px 0; font-size: 13px; color: #666;">Questions? Contact us at <a href="mailto:${this.supportEmail}" style="color: #6B9E8B; text-decoration: none; font-weight: 500;">${this.supportEmail}</a></p>
              <p style="margin: 0; color: #999; font-size: 11px;">© ${new Date().getFullYear()} Orouwan. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getAbandonedCartTemplate(data: AbandonedCartEmailData): string {
    const itemsHtml = data.items
      .slice(0, 3)
      .map(
        (item) => `
      <tr style="border-bottom: 1px solid #eee;">
        <td style="padding: 15px 10px;">
          <strong style="font-size: 15px;">${item.productName}</strong><br />
          <span style="color: #666; font-size: 13px;">Qty: ${item.quantity}</span>
        </td>
        <td style="padding: 15px 10px; text-align: right; font-weight: 700; font-size: 15px;">
          ৳${(item.price * item.quantity).toLocaleString()}
        </td>
      </tr>
    `,
      )
      .join('');

    return `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f8f9fa;">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; background: white;">
          <!-- Top Accent Bar -->
          <tr>
            <td style="height: 4px; background: #f59e0b;"></td>
          </tr>

          <!-- Header -->
          <tr>
            <td style="padding: 40px 40px 30px 40px; text-align: center;">
              <table cellpadding="0" cellspacing="0" style="margin: 0 auto 20px auto;">
                <tr>
                  <td style="background: #fef3c7; border-radius: 6px; padding: 20px;">
                    
                  </td>
                </tr>
              </table>
              <h1 style="color: #1a1a1a; margin: 0; font-size: 26px; font-weight: 700;">Don't Miss Out!</h1>
              <p style="color: #666; margin: 12px 0 0 0; font-size: 16px;">Your items are waiting for you</p>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 20px 40px 40px 40px;">
              <h2 style="margin: 0 0 15px 0; font-size: 20px;">Hi ${data.customerName},</h2>
              <p style="color: #555; margin: 0 0 25px 0; line-height: 1.7;">You left some amazing items in your cart. Complete your purchase before they're gone!</p>

              <!-- Items Table -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 25px 0; border: 1px solid #eee; border-radius: 6px; overflow: hidden;">
                ${itemsHtml}
              </table>

              <!-- Cart Total -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 20px 0; background: #f8fafa; padding: 20px; border-radius: 6px;">
                <tr>
                  <td style="font-size: 18px; font-weight: 700; text-align: right; color: #1a1a1a;">
                    Cart Total: ৳${data.cartTotal.toLocaleString()}
                  </td>
                </tr>
              </table>

              <!-- CTA Button -->
              <table cellpadding="0" cellspacing="0" style="margin: 35px auto;">
                <tr>
                  <td style="background: #f59e0b; border-radius: 8px;">
                    <a href="${data.cartUrl}" style="display: inline-block; padding: 16px 45px; color: white; text-decoration: none; font-weight: 600; font-size: 15px; letter-spacing: 0.5px;">
                      Complete Purchase 
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background: #fafafa; padding: 35px 40px; text-align: center; border-top: 1px solid #eee;">
              <p style="margin: 0 0 12px 0; font-size: 13px; color: #666;">Questions? Contact us at <a href="mailto:${this.supportEmail}" style="color: #6B9E8B; text-decoration: none; font-weight: 500;">${this.supportEmail}</a></p>
              <p style="margin: 0; color: #999; font-size: 11px;">© ${new Date().getFullYear()} Orouwan. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getLowStockAlertTemplate(data: LowStockAlertData): string {
    return `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f8f9fa;">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; background: white;">
          <!-- Top Accent Bar -->
          <tr>
            <td style="height: 4px; background: #f59e0b;"></td>
          </tr>

          <!-- Header -->
          <tr>
            <td style="padding: 40px 40px 30px 40px; text-align: center;">
              <table cellpadding="0" cellspacing="0" style="margin: 0 auto 20px auto;">
                <tr>
                  <td style="background: #fef3c7; border-radius: 6px; padding: 20px;">
                    
                  </td>
                </tr>
              </table>
              <h1 style="color: #1a1a1a; margin: 0; font-size: 26px; font-weight: 700;">Low Stock Alert</h1>
              <p style="color: #666; margin: 12px 0 0 0; font-size: 16px;">Action required: Product running low</p>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 20px 40px 40px 40px;">
              <p style="color: #555; margin: 0 0 25px 0; line-height: 1.7;">The following product is running low on stock:</p>

              <!-- Alert Box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 25px 0; background: #fef9e7; padding: 25px; border-radius: 6px; border-left: 4px solid #f59e0b;">
                <tr>
                  <td style="color: #555; font-size: 14px; line-height: 2;">
                    <strong>Product:</strong> ${data.productName}<br />
                    <strong>Variant:</strong> ${data.variantName}<br />
                    <strong>Current Stock:</strong> <span style="color: #dc2626; font-weight: 700; font-size: 18px;">${data.currentStock} units</span><br />
                    <strong>Threshold:</strong> ${data.threshold} units
                  </td>
                </tr>
              </table>

              <!-- Action Note -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 25px 0; background: #f8fafa; padding: 20px; border-radius: 6px; border-left: 4px solid #6B9E8B;">
                <tr>
                  <td style="color: #555; font-size: 14px; line-height: 1.6;">
                     Please restock soon to avoid losing sales and disappointing customers.
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background: #fafafa; padding: 35px 40px; text-align: center; border-top: 1px solid #eee;">
              <p style="margin: 0 0 12px 0; font-size: 13px; color: #666;">Questions? Contact us at <a href="mailto:${this.supportEmail}" style="color: #6B9E8B; text-decoration: none; font-weight: 500;">${this.supportEmail}</a></p>
              <p style="margin: 0; color: #999; font-size: 11px;">© ${new Date().getFullYear()} Orouwan Inventory System</p>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getFirstOrderCouponTemplate(data: FirstOrderCouponEmailData): string {
    const discountDisplay =
      data.discountType === 'percentage'
        ? `${data.discountValue}% OFF`
        : `৳${data.discountValue} OFF`;

    const expirationText = data.expiresInDays
      ? `This coupon expires in <strong>${data.expiresInDays} days</strong>`
      : '';

    return `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f8f9fa;">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; background: white;">
          <!-- Top Accent Bar -->
          <tr>
            <td style="height: 4px; background: #6B9E8B;"></td>
          </tr>

          <!-- Header -->
          <tr>
            <td style="padding: 40px 40px 30px 40px; text-align: center;">
              <table cellpadding="0" cellspacing="0" style="margin: 0 auto 20px auto;">
                
              </table>
              <h1 style="color: #1a1a1a; margin: 0; font-size: 26px; font-weight: 700;">Welcome to Orouwan!</h1>
              <p style="color: #666; margin: 12px 0 0 0; font-size: 16px;">Your exclusive first-order discount is here</p>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 20px 40px 40px 40px;">
              <p style="color: #555; font-size: 15px; margin: 0 0 30px 0; line-height: 1.7; text-align: center;">
                ${data.customerName ? `Hi ${data.customerName},` : 'Hi there,'}<br />
                Thank you for joining us! Here's an exclusive discount to get you started on your first order.
              </p>

              <!-- Coupon Box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 30px 0;">
                <tr>
                  <td style="background: #f8fafa; border: 2px solid #6B9E8B; border-radius: 6px; padding: 35px 30px; text-align: center;">
                    <p style="color: #6B9E8B; font-size: 12px; margin: 0 0 12px 0; text-transform: uppercase; letter-spacing: 2px; font-weight: 600;">Your Coupon Code</p>
                    <h2 style="color: #1a1a1a; margin: 0 0 20px 0; font-size: 38px; letter-spacing: 3px; font-weight: 800; font-family: 'Courier New', monospace;">${data.couponCode}</h2>
                    <div style="display: inline-block; padding: 12px 35px; border-radius: 50px; font-size: 20px; font-weight: 700; background: #6B9E8B; color: white;">
                      ${discountDisplay}
                    </div>
                    ${expirationText ? `<p style="color: #999; margin: 18px 0 0 0; font-size: 13px;">${expirationText}</p>` : ''}
                  </td>
                </tr>
              </table>

              <!-- Instructions -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 30px 0;">
                <tr>
                  <td style="background: #fafafa; padding: 25px 30px; border-radius: 6px;">
                    <h3 style="margin: 0 0 18px 0; color: #1a1a1a; font-size: 16px; font-weight: 600;">How to use:</h3>
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding: 8px 0; color: #555; font-size: 14px; line-height: 1.6;">
                          <span style="color: #6B9E8B; font-weight: 600;">1.</span> Browse our collection and add items to your cart
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #555; font-size: 14px; line-height: 1.6;">
                          <span style="color: #6B9E8B; font-weight: 600;">2.</span> Enter this coupon code at checkout
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #555; font-size: 14px; line-height: 1.6;">
                          <span style="color: #6B9E8B; font-weight: 600;">3.</span> Enjoy your discount!
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- CTA Button -->
              <table cellpadding="0" cellspacing="0" style="margin: 35px auto;">
                <tr>
                  <td style="background: #6B9E8B; border-radius: 8px;">
                    <a href="${data.websiteUrl}" style="display: inline-block; padding: 16px 45px; color: white; text-decoration: none; font-weight: 600; font-size: 15px; letter-spacing: 0.5px;">
                      Start Shopping 
                    </a>
                  </td>
                </tr>
              </table>

              <p style="color: #aaa; font-size: 12px; text-align: center; margin: 30px 0 0 0; line-height: 1.5;">
                This coupon is valid for first-time customers only.<br />
                Cannot be combined with other offers.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background: #fafafa; padding: 35px 40px; text-align: center; border-top: 1px solid #eee;">
              <p style="margin: 0 0 12px 0; font-size: 13px; color: #666;">Questions? Contact us at <a href="mailto:${this.supportEmail}" style="color: #6B9E8B; text-decoration: none; font-weight: 500;">${this.supportEmail}</a></p>
              <p style="margin: 0; color: #999; font-size: 11px;">© ${new Date().getFullYear()} Orouwan. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  private getGuestAccountInvitationTemplate(
    data: GuestAccountInvitationEmailData,
  ): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f8f9fa;">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; background: white;">
          <!-- Top Accent Bar -->
          <tr>
            <td style="height: 4px; background: #6B9E8B;"></td>
          </tr>

          <!-- Header -->
          <tr>
            <td style="padding: 40px 40px 30px 40px; text-align: center;">
              <h1 style="color: #1a1a1a; margin: 0; font-size: 26px; font-weight: 700;">Complete Your Profile</h1>
              <p style="color: #666; margin: 12px 0 0 0; font-size: 16px;">Unlock exclusive benefits at Orouwan</p>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 20px 40px 40px 40px;">
              <h2 style="margin: 0 0 15px 0; font-size: 20px;">Hi ${data.customerName},</h2>
              <p style="color: #555; margin: 0 0 15px 0; line-height: 1.7;">Thank you for your recent order! To make your shopping experience even better, we invite you to create a free Orouwan account.</p>
              <p style="color: #555; margin: 0 0 25px 0; line-height: 1.7;">By creating an account, you can:</p>
              
              <!-- Benefits List -->
              <ul style="color: #555; margin: 0 0 30px 0; padding-left: 20px; line-height: 2; font-size: 14px;">
                <li>📦 <strong>Track orders</strong> in real time.</li>
                <li>📜 View your <strong>purchase history</strong>.</li>
                <li>⚡ <strong>Checkout faster</strong> next time.</li>
                <li>🎟️ Receive <strong>exclusive members-only discounts</strong>.</li>
              </ul>

              <!-- CTA Button -->
              <table cellpadding="0" cellspacing="0" style="margin: 35px auto;">
                <tr>
                  <td style="background: #6B9E8B; border-radius: 8px;">
                    <a href="${data.registerUrl}" style="display: inline-block; padding: 16px 45px; color: white; text-decoration: none; font-weight: 600; font-size: 15px; letter-spacing: 0.5px;">
                      Create My Account
                    </a>
                  </td>
                </tr>
              </table>

              <p style="color: #999; font-size: 12px; text-align: center; margin: 30px 0 0 0; line-height: 1.5;">
                If you have any questions, feel free to reply to this email.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background: #fafafa; padding: 35px 40px; text-align: center; border-top: 1px solid #eee;">
              <p style="margin: 0 0 12px 0; font-size: 13px; color: #666;">Questions? Contact us at <a href="mailto:${this.supportEmail}" style="color: #6B9E8B; text-decoration: none; font-weight: 500;">${this.supportEmail}</a></p>
              <p style="margin: 0; color: #999; font-size: 11px;">© ${new Date().getFullYear()} Orouwan. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }
}
