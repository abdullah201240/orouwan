import 'dotenv/config';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { PrismaClient } from '../../generated/prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

// Use a singleton pattern to prevent multiple PrismaClient instances
let prismaInstance: PrismaClient | null = null;

export function getPrismaForAuth(): PrismaClient {
  if (!prismaInstance) {
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: parseInt(process.env.DB_POOL_MAX || '20', 10),
    });

    pool.on('error', (err) => {
      console.error('Unexpected database pool error in Auth:', err.stack);
    });

    const adapter = new PrismaPg(pool);
    prismaInstance = new PrismaClient({ adapter });
  }

  return prismaInstance;
}

const prisma = getPrismaForAuth();

async function sendEmailViaBrevo(
  to: string,
  name: string,
  subject: string,
  htmlContent: string,
) {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    console.warn(
      'Brevo API key not configured in Auth - skipping email sending',
    );
    return;
  }
  const senderEmail = process.env.BREVO_SENDER_EMAIL || 'noreply@orouwan.com';
  const senderName = process.env.BREVO_SENDER_NAME || 'Orouwan';

  try {
    const payload = {
      sender: { name: senderName, email: senderEmail },
      to: [{ email: to, name }],
      subject,
      htmlContent,
    };

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Brevo API Error in Auth:', response.status, errorData);
    } else {
      console.log(`Auth email successfully sent to ${to} (${subject})`);
    }
  } catch (err) {
    console.error('Failed to send auth email:', err);
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const authSecret = process.env.BETTER_AUTH_SECRET;
if (process.env.NODE_ENV === 'production' && !authSecret) {
  throw new Error(
    'BETTER_AUTH_SECRET environment variable must be set in production',
  );
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  secret: authSecret || 'fallback-secret-for-development-only',
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:8000',
  trustedOrigins: process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',')
    : [
        'http://localhost:3000',
        'http://localhost:3001',
        'http://localhost:3002',
      ],

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false, // Verification email is sent but not mandatory to login
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },

  emailVerification: {
    sendOnSignUp: true,
    sendVerificationEmail: async ({ user, url }) => {
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head><meta charset="utf-8"></head>
        <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8f9fa;">
          <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 20px auto; background: white; border-radius: 8px; overflow: hidden; border: 1px solid #eee;">
            <tr><td style="height: 4px; background: #6B9E8B;"></td></tr>
            <tr>
              <td style="padding: 40px; text-align: center;">
                <h1 style="color: #1a1a1a; margin: 0; font-size: 24px; font-weight: 700; font-family: Georgia, serif;">Verify Your Email</h1>
                <p style="color: #666; margin: 12px 0 0 0; font-size: 15px; line-height: 1.6;">Thank you for registering at Orouwan. Please verify your email address to secure your account:</p>
                <table cellpadding="0" cellspacing="0" style="margin: 30px auto;">
                  <tr>
                    <td style="background: #6B9E8B; border-radius: 8px;">
                      <a href="${url}" target="_blank" style="display: inline-block; padding: 15px 40px; color: white; text-decoration: none; font-weight: 600; font-size: 14px; letter-spacing: 0.5px;">
                        Verify Email Address
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="color: #999; font-size: 11px; margin-top: 30px; line-height: 1.5;">
                  If you didn't create an account with Orouwan, you can safely ignore this email.
                </p>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `;
      await sendEmailViaBrevo(
        user.email,
        user.name,
        'Verify Your Email - Orouwan',
        htmlContent,
      );
    },
  },

  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          const clientUrl = process.env.CORS_ORIGIN
            ? process.env.CORS_ORIGIN.split(',')[0]
            : 'http://localhost:3000';
          const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head><meta charset="utf-8"></head>
            <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8f9fa;">
              <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 20px auto; background: white; border-radius: 8px; overflow: hidden; border: 1px solid #eee;">
                <tr><td style="height: 4px; background: #6B9E8B;"></td></tr>
                <tr>
                  <td style="padding: 40px;">
                    <h1 style="color: #1a1a1a; margin: 0 0 15px 0; font-size: 24px; font-weight: 700; font-family: Georgia, serif; text-align: center;">Welcome to Orouwan! 🎉</h1>
                    <p style="color: #555; font-size: 14px; line-height: 1.6; margin-bottom: 25px;">
                      Hi ${escapeHtml(user.name || '')},<br><br>
                      We're thrilled to welcome you to Orouwan. Your account has been successfully created. You can now track your orders, manage your profile, and checkout faster.
                    </p>
                    <table cellpadding="0" cellspacing="0" style="margin: 30px auto;">
                      <tr>
                        <td style="background: #6B9E8B; border-radius: 8px;">
                          <a href="${clientUrl}" target="_blank" style="display: inline-block; padding: 14px 40px; color: white; text-decoration: none; font-weight: 600; font-size: 14px; letter-spacing: 0.5px;">
                            Start Exploring
                          </a>
                        </td>
                      </tr>
                    </table>
                    <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
                    <p style="color: #999; font-size: 11px; text-align: center; margin: 0; line-height: 1.5;">
                      Need support? Contact us at <a href="mailto:support@orouwan.com" style="color: #6B9E8B; text-decoration: none;">support@orouwan.com</a>.
                    </p>
                  </td>
                </tr>
              </table>
            </body>
            </html>
          `;
          await sendEmailViaBrevo(
            user.email,
            user.name,
            'Welcome to Orouwan!',
            htmlContent,
          );
        },
      },
    },
  },

  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    },
    facebook: {
      clientId: process.env.FACEBOOK_CLIENT_ID || '',
      clientSecret: process.env.FACEBOOK_CLIENT_SECRET || '',
    },
  },

  user: {
    additionalFields: {
      // You can add custom fields here if needed
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // 1 day
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60, // 5 minutes
    },
  },

  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ['google', 'facebook'],
    },
  },

  advanced: {
    cookies: {
      session_token: {
        name: 'better-auth.session_token',
        options: {
          httpOnly: true,
          sameSite: 'lax',
          path: '/',
          secure: process.env.NODE_ENV === 'production',
        },
      },
    },
    defaultCookieAttributes: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    },
  },
});

export type Session = typeof auth.$Infer.Session;
