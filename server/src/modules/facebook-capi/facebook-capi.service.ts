import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

@Injectable()
export class FacebookCapiService {
  private readonly logger = new Logger(FacebookCapiService.name);
  private readonly pixelId: string;
  private readonly accessToken: string;

  constructor(private readonly configService: ConfigService) {
    this.pixelId = this.configService.get<string>('FB_PIXEL_ID') || '';
    this.accessToken =
      this.configService.get<string>('FB_CAPI_ACCESS_TOKEN') || '';
  }

  private sha256(value: string): string {
    return crypto
      .createHash('sha256')
      .update(value.trim().toLowerCase())
      .digest('hex');
  }

  async sendPurchaseEvent(
    order: any,
    clientIp?: string,
    userAgent?: string,
  ): Promise<void> {
    if (!this.pixelId || !this.accessToken) {
      this.logger.warn(
        'Facebook Conversions API: FB_PIXEL_ID or FB_CAPI_ACCESS_TOKEN is missing. Skipping purchase event.',
      );
      return;
    }

    try {
      const emailHash = order.customerEmail
        ? this.sha256(order.customerEmail)
        : undefined;
      const rawPhone = order.customerPhone || '';
      const cleanPhone = rawPhone.replace(/\+/g, '').replace(/[\s\-()]/g, '');
      const phoneHash = cleanPhone
        ? this.sha256(cleanPhone)
        : undefined;

      // Clean customer name to get first/last name hashes if possible
      const nameParts = (order.customerName || '').trim().split(/\s+/);
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';

      const userData: any = {
        client_ip_address: clientIp || undefined,
        client_user_agent: userAgent || undefined,
      };

      if (emailHash) userData.em = [emailHash];
      if (phoneHash) userData.ph = [phoneHash];
      if (firstName) userData.fn = [this.sha256(firstName)];
      if (lastName) userData.ln = [this.sha256(lastName)];

      // external_id — hashed userId for server↔browser event deduplication.
      // Must match the external_id sent by the browser pixel (DataLayer.tsx).
      if (order.userId) {
        userData.external_id = [this.sha256(String(order.userId))];
      }

      const payload = {
        data: [
          {
            event_name: 'Purchase',
            event_time: Math.floor(Date.now() / 1000),
            event_id: order.orderNumber, // Matches browser pixel event ID for deduplication
            user_data: userData,
            custom_data: {
              currency: 'BDT',
              value: Number(order.total),
            },
            action_source: 'website',
            event_source_url: `${this.configService.get<string>('NEXT_APP_URL') || 'https://orouwan.com'}/checkout`,
          },
        ],
      };

      const url = `https://graph.facebook.com/v19.0/${this.pixelId}/events?access_token=${this.accessToken}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errText = await response.text();
        this.logger.error(
          `Facebook Conversions API failed: ${response.status} - ${errText}`,
        );
      } else {
        this.logger.log(
          `Facebook Conversions API Purchase event sent successfully for Order: ${order.orderNumber}`,
        );
      }
    } catch (error) {
      this.logger.error('Error sending Facebook Conversions API event:', error);
    }
  }
}
