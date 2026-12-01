import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { EmailService } from '../email/email.service';
import { RedisService } from '../redis/redis.service';

@Processor('abandoned-cart')
export class AbandonedCartProcessor extends WorkerHost {
  private readonly logger = new Logger(AbandonedCartProcessor.name);
  private readonly ABANDONMENT_THRESHOLD = 2 * 60 * 60 * 1000; // 2 hours in milliseconds
  private readonly EMAIL_COOLDOWN_KEY_PREFIX = 'abandoned-cart-email:';

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly redis: RedisService,
    @InjectQueue('email-queue') private readonly emailQueue: Queue,
  ) {
    super();
  }

  async process(job: Job, token?: string): Promise<any> {
    this.logger.log('🛒 Checking for abandoned carts...');

    try {
      const now = new Date();
      const thresholdDate = new Date(
        now.getTime() - this.ABANDONMENT_THRESHOLD,
      );

      // Find carts with items that are older than 2 hours
      const abandonedCarts = await this.prisma.cartItem.groupBy({
        by: ['sessionId'],
        where: {
          deletedAt: null,
          createdAt: {
            lte: thresholdDate,
          },
        },
        _count: {
          id: true,
        },
        _max: {
          createdAt: true,
        },
      });

      this.logger.log(
        `📦 Found ${abandonedCarts.length} potentially abandoned carts`,
      );

      let emailsSent = 0;

      for (const cart of abandonedCarts) {
        try {
          const sessionId = cart.sessionId;
          const lastActivity = cart._max.createdAt;

          if (!lastActivity) continue;

          // Check if this session already has an order (cart was converted)
          const existingOrder = await this.prisma.order.findFirst({
            where: {
              OR: [{ sessionId }, { userId: sessionId }],
              createdAt: {
                gte: lastActivity,
              },
            },
          });

          if (existingOrder) {
            this.logger.debug(
              `✅ Cart ${sessionId} converted to order ${existingOrder.orderNumber}`,
            );
            continue;
          }

          // Check if email was already sent recently (within 24 hours) - using Redis
          const cooldownSent = await this.checkEmailCooldown(sessionId);

          if (cooldownSent) {
            this.logger.debug(
              `⏭️ Cart ${sessionId} email sent recently, skipping`,
            );
            continue;
          }

          // Get cart items with product details
          const cartItems = await this.prisma.cartItem.findMany({
            where: {
              sessionId,
              deletedAt: null,
            },
            include: {
              variant: {
                include: {
                  product: true,
                  images: { where: { sortOrder: 0 }, take: 1 },
                },
              },
            },
          });

          if (cartItems.length === 0) continue;

          // Extract customer email from Redis or session
          const sessionData = await this.getSessionEmail(sessionId);
          if (!sessionData?.email) {
            this.logger.debug(`⚠️ No email found for cart ${sessionId}`);
            continue;
          }

          // Build email data
          const emailData = {
            email: sessionData.email,
            customerName: sessionData.name || 'Customer',
            items: cartItems.map((item) => ({
              productName: item.variant.product.name,
              imageUrl: item.variant.images[0]?.imageUrl || undefined,
              price: Number(item.variant.product.price),
              quantity: item.quantity,
            })),
            cartTotal: cartItems.reduce((sum, item) => {
              return sum + Number(item.variant.product.price) * item.quantity;
            }, 0),
            cartUrl: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/cart`,
          };

          // Add to email queue
          await this.emailQueue.add(
            'abandoned-cart',
            {
              data: emailData,
            },
            {
              attempts: 3,
              backoff: {
                type: 'exponential',
                delay: 2000,
              },
              removeOnComplete: true,
            },
          );

          // Mark email as sent in Redis (24 hour cooldown)
          await this.setEmailCooldown(sessionId);

          emailsSent++;
          this.logger.log(
            `✅ Abandoned cart email queued for ${sessionData.email}`,
          );
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : 'Unknown error';
          this.logger.error(
            `❌ Failed to process cart ${cart.sessionId}: ${errorMessage}`,
          );
        }
      }

      this.logger.log(
        `🎉 Abandoned cart check complete. Emails sent: ${emailsSent}`,
      );
      return { processed: abandonedCarts.length, emailsSent };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(
        `❌ Failed to process abandoned cart job: ${errorMessage}`,
      );
      throw error;
    }
  }

  private async checkEmailCooldown(sessionId: string): Promise<boolean> {
    try {
      // Check Redis for cooldown key
      const key = `${this.EMAIL_COOLDOWN_KEY_PREFIX}${sessionId}`;
      const exists = await this.redis.exists(key);
      return exists;
    } catch {
      return false;
    }
  }

  private async setEmailCooldown(sessionId: string): Promise<void> {
    try {
      // Set cooldown in Redis (24 hours)
      const key = `${this.EMAIL_COOLDOWN_KEY_PREFIX}${sessionId}`;
      await this.redis.set(key, '1', 86400); // 24 hours
    } catch {
      // Silently fail
    }
  }

  private async getSessionEmail(
    sessionId: string,
  ): Promise<{ email: string; name?: string } | null> {
    try {
      // Get email from Redis (stored during checkout)
      const emailKey = `checkout-email:${sessionId}`;
      const emailData = await this.redis.get(emailKey);

      if (emailData) {
        return JSON.parse(emailData);
      }

      return null;
    } catch {
      return null;
    }
  }
}
