"use client";

import { useSearchParams } from 'next/navigation';
import { EmailTemplate } from '@/components/email-template';
import { Suspense, useEffect, useState } from 'react';

export default function EmailPreviewPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-100 p-8">Loading preview...</div>}>
      <EmailPreviewContent />
    </Suspense>
  );
}

function EmailPreviewContent() {
  const searchParams = useSearchParams();
  const [code, setCode] = useState('123456');
  const [email, setEmail] = useState('test@example.com');
  const [language, setLanguage] = useState<'fr' | 'ar' | 'en'>('fr');

  useEffect(() => {
    const codeParam = searchParams.get('code');
    const emailParam = searchParams.get('email');
    const langParam = searchParams.get('lang');

    if (codeParam) setCode(codeParam);
    if (emailParam) setEmail(emailParam);
    if (langParam === 'ar' || langParam === 'en' || langParam === 'fr') {
      setLanguage(langParam);
    }
  }, [searchParams]);

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Email Preview</h1>
        <p className="text-gray-600 mt-2">This is a preview of the password reset email.</p>
      </div>

      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-gray-700 mb-2">Email Details:</h2>
          <div className="text-sm text-gray-600 space-y-1">
            <p><span className="font-semibold">To:</span> {email}</p>
            <p><span className="font-semibold">Subject:</span> {language === 'fr' ? 'Réinitialisation de votre mot de passe' : language === 'ar' ? 'إعادة تعيين كلمة المرور' : 'Password Reset'} OpenLegaMa</p>
          </div>
        </div>

        <div className="border-t pt-4">
          <div className="text-xs text-gray-500 mb-2">EMAIL CONTENT:</div>
          <EmailTemplate code={code} email={email} language={language} />
        </div>
      </div>

      <div className="rounded-lg border border-border bg-muted p-4">
        <h3 className="mb-2 text-sm font-semibold text-foreground">Production Configuration:</h3>
        <p className="text-sm text-muted-foreground">
          In production, this email would be sent via an email service like:
        </p>
        <ul className="mt-2 list-disc pl-5 text-sm text-muted-foreground">
          <li>SendGrid</li>
          <li>Mailgun</li>
          <li>AWS SES</li>
          <li>SMTP service</li>
        </ul>
      </div>
    </div>
  );
}
