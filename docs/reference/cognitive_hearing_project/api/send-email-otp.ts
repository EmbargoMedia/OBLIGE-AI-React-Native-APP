import type { IncomingMessage, ServerResponse } from 'http';
import nodemailer from 'nodemailer';

async function parseBody(req: IncomingMessage & { body?: any }): Promise<any> {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return new Promise((resolve) => {
    let body = '';
    req.on('data', (chunk: any) => {
      body += chunk;
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch {
        resolve({});
      }
    });
  });
}

function sendJson(res: ServerResponse & { status?: (code: number) => any; json?: (data: any) => any }, status: number, data: any) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (typeof res.status === 'function' && typeof res.json === 'function') {
    return res.status(status).json(data);
  }
  res.statusCode = status;
  res.end(JSON.stringify(data));
}

export default async function handler(
  req: IncomingMessage & { body?: any },
  res: ServerResponse & { status?: (code: number) => any; json?: (data: any) => any }
) {
  // Handle CORS preflight
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  try {
    const parsed = await parseBody(req);
    const { email, code } = parsed;

    if (!email || !code) {
      return sendJson(res, 400, { success: false, error: 'Email and code are required' });
    }

    const gmailUser = (process.env.GMAIL_USER || process.env.VITE_GMAIL_USER || '').trim();
    const gmailPass = (process.env.GMAIL_APP_PASSWORD || process.env.VITE_GMAIL_APP_PASSWORD || '').trim();

    if (!gmailUser || !gmailPass || gmailUser.includes('your-email')) {
      return sendJson(res, 200, {
        success: false,
        requiresConfig: true,
        error: 'GMAIL_USER or GMAIL_APP_PASSWORD not configured in environment variables',
      });
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailPass,
      },
    });

    await transporter.sendMail({
      from: `"OBLIGE AI" <${gmailUser}>`,
      to: email,
      subject: `[OBLIGE AI] Your Verification Code is ${code}`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff;">
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 20px;">
            <span style="font-weight: 900; font-size: 18px; color: #7e22ce;">OBLIGE AI</span>
            <span style="font-size: 11px; background: #f3e8ff; color: #6b21a8; padding: 2px 8px; border-radius: 6px; font-weight: bold;">Clinical Care</span>
          </div>
          <h2 style="color: #0f172a; font-size: 20px; font-weight: 800; margin-bottom: 8px;">Email Verification</h2>
          <p style="color: #475569; font-size: 14px; line-height: 1.5; margin-bottom: 24px;">Please enter the 6-digit verification code below to verify your email address on the OBLIGE AI Hearing & Cognitive Wellness Platform.</p>
          
          <div style="background-color: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 12px; padding: 18px; text-align: center; margin-bottom: 24px;">
            <span style="font-family: monospace; font-size: 32px; font-weight: 900; letter-spacing: 6px; color: #7e22ce;">${code}</span>
          </div>
          
          <p style="color: #64748b; font-size: 12px; line-height: 1.4;">This verification code is valid for 3 minutes. If you did not request this verification, please disregard this email.</p>
          <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 20px 0;" />
          <p style="color: #94a3b8; font-size: 11px; text-align: center;">Copyright © EMBARGO MEDIA Inc. All rights reserved.</p>
        </div>
      `,
    });

    return sendJson(res, 200, {
      success: true,
      message: `Verification code sent to ${email} via Gmail`,
    });
  } catch (err: unknown) {
    console.error('[send-email-otp] Error:', err);
    const message = err instanceof Error ? err.message : 'Failed to send email via Gmail';
    return sendJson(res, 500, { success: false, error: message });
  }
}

