import { NextRequest, NextResponse } from 'next/server';
import sgMail from '@sendgrid/mail';
import {
  normalizeClientIp,
  readJsonObject,
  validatePasswordResetPayload,
} from '@/lib/api-guardrails';
import {
  isPasswordResetEmailEnabled,
  PASSWORD_RESET_EMAIL_UNAVAILABLE,
} from '@/lib/password-reset-availability';
import { authRateLimiter, redactEmail, sanitizeForLogging } from '@/lib/security';

export async function POST(request: NextRequest) {
  try {
    if (!isPasswordResetEmailEnabled()) {
      return NextResponse.json(
        {
          success: false,
          error: PASSWORD_RESET_EMAIL_UNAVAILABLE,
        },
        { status: 503 }
      );
    }

    const clientIp = normalizeClientIp(request);
    if (!authRateLimiter.isAllowed(clientIp)) {
      const resetTime = authRateLimiter.getResetTime(clientIp);
      const waitTime = Math.ceil((resetTime - Date.now()) / 1000);
      return NextResponse.json(
        { success: false, error: 'Too many requests', retryAfter: waitTime },
        { status: 429 }
      );
    }

    const parsedBody = await readJsonObject(request, 8 * 1024);
    if (!parsedBody.ok) {
      return NextResponse.json(
        { success: false, error: parsedBody.problem.message },
        { status: parsedBody.problem.status }
      );
    }

    const payload = validatePasswordResetPayload(parsedBody.data);
    if (!payload.ok) {
      return NextResponse.json(
        { success: false, error: payload.problem.message },
        { status: payload.problem.status }
      );
    }

    if (!process.env.SENDGRID_API_KEY || !process.env.SENDGRID_FROM_EMAIL) {
      console.error('[API] Password reset email provider is not configured');
      return NextResponse.json(
        { success: false, error: 'Email provider is not configured' },
        { status: 503 }
      );
    }

    const { email, code, language } = payload.data;

    // Générer le contenu de l'email
    const emailContent = generatePasswordResetEmail(code, email, language);

    // Envoyer l'email via SendGrid
    sgMail.setApiKey(process.env.SENDGRID_API_KEY);
    const msg = {
      to: email,
      from: {
        email: process.env.SENDGRID_FROM_EMAIL,
        name: process.env.SENDGRID_FROM_NAME || 'OpenLegaMa',
      },
      subject: emailContent.subject,
      html: emailContent.html,
      text: emailContent.html.replace(/<[^>]*>/g, ''),
    };

    await sgMail.send(msg);

    console.log('[API] Password reset email sent:', redactEmail(email));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[API] Erreur lors de l\'envoi de l\'email:', sanitizeForLogging(error));
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to send email'
      },
      { status: 500 }
    );
  }
}

/**
 * Génère le contenu HTML de l'email de réinitialisation
 */
function generatePasswordResetEmail(
  code: string,
  email: string,
  language: 'fr' | 'ar' | 'en'
): { subject: string; html: string } {
  const content = {
    fr: {
      title: 'Réinitialisation de votre mot de passe',
      greeting: 'Bonjour,',
      line1: 'Vous avez demandé à réinitialiser votre mot de passe.',
      line2: 'Voici votre code de réinitialisation :',
      line3: 'Ce code expirera dans 15 minutes.',
      line4: 'Si vous n\'avez pas fait cette demande, ignorez cet email.',
      regards: 'Cordialement,',
      team: 'Équipe OpenLegaMa'
    },
    ar: {
      title: 'إعادة تعيين كلمة المرور',
      greeting: 'مرحباً,',
      line1: 'لقد طلبت إعادة تعيين كلمة المرور الخاصة بك.',
      line2: 'إليك رمز إعادة التعيين:',
      line3: 'ستنتهي صلاحية هذا الرمز خلال 15 دقيقة.',
      line4: 'إذا لم تقم بهذا الطلب، تجاهل هذا البريد الإلكتروني.',
      regards: 'تحياتي,',
      team: 'فريق OpenLegaMa'
    },
    en: {
      title: 'Password Reset',
      greeting: 'Hello,',
      line1: 'You have requested to reset your password.',
      line2: 'Here is your reset code:',
      line3: 'This code will expire in 15 minutes.',
      line4: 'If you did not make this request, please ignore this email.',
      regards: 'Best regards,',
      team: 'OpenLegaMa Team'
    }
  };

  const t = content[language];
  const isRTL = language === 'ar';

  const html = `
<!DOCTYPE html>
<html lang="${language}" dir="${isRTL ? 'rtl' : 'ltr'}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${t.title}</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background-color: #f3f4f6; }
    .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; }
    .header { background: linear-gradient(135deg, #1e293b 0%, #334155 100%); padding: 30px; text-align: center; }
    .header h1 { color: #60a5fa; margin: 0; font-size: 28px; font-weight: bold; }
    .content { padding: 40px 30px; }
    .content h2 { color: #1e293b; font-size: 24px; margin: 0 0 20px 0; }
    .content p { color: #374151; font-size: 16px; line-height: 1.6; margin: 0 0 15px 0; }
    .code-box { background: linear-gradient(135deg, #f9fafb 0%, #f3f4f6 100%); border: 2px solid #e5e7eb; border-radius: 12px; padding: 25px; text-align: center; margin: 25px 0; }
    .code-box p { color: #6b7280; font-size: 14px; margin: 0 0 10px 0; }
    .code { font-size: 36px; font-weight: bold; color: #1e293b; letter-spacing: 8px; }
    .footer { background-color: #f9fafb; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb; }
    .footer p { color: #9ca3af; font-size: 12px; margin: 0; }
    .regards { margin-top: 20px; padding-top: 20px; border-top: 1px solid #e5e7eb; }
    .regards p { color: #374151; font-size: 16px; margin: 0 0 5px 0; }
    .regards .team { color: #1e293b; font-weight: bold; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>OpenLegaMa</h1>
    </div>
    <div class="content">
      <h2>${t.title}</h2>
      <p>${t.greeting}</p>
      <p>${t.line1}</p>
      <div class="code-box">
        <p>${t.line2}</p>
        <div class="code">${code}</div>
      </div>
      <p>${t.line3}</p>
      <p>${t.line4}</p>
      <div class="regards">
        <p>${t.regards}</p>
        <p class="team">${t.team}</p>
      </div>
    </div>
    <div class="footer">
      <p>© 2026 OpenLegaMa. ${language === 'ar' ? 'جميع الحقوق محفوظة.' : 'All rights reserved.'}</p>
    </div>
  </div>
</body>
</html>`;

  return {
    subject: `${t.title} - OpenLegaMa`,
    html
  };
}
