import React from 'react';

interface EmailTemplateProps {
  code: string;
  email: string;
  language: 'fr' | 'ar' | 'en';
}

export const EmailTemplate: React.FC<EmailTemplateProps> = ({ code, email: _email, language }) => {
  const content = {
    fr: {
      title: 'Réinitialisation de votre mot de passe OpenLegaMa',
      greeting: 'Bonjour,',
      line1: 'Vous avez demandé à réinitialiser votre mot de passe.',
      line2: 'Voici votre code de réinitialisation :',
      line3: 'Ce code expirera dans 15 minutes.',
      line4: 'Si vous n\'avez pas fait cette demande, ignorez cet email.',
      regards: 'Cordialement,',
      team: 'Équipe OpenLegaMa'
    },
    ar: {
      title: 'إعادة تعيين كلمة المرور الخاصة بك OpenLegaMa',
      greeting: 'مرحباً,',
      line1: 'لقد طلبت إعادة تعيين كلمة المرور الخاصة بك.',
      line2: 'إليك رمز إعادة التعيين:',
      line3: 'ستنتهي صلاحية هذا الرمز خلال 15 دقيقة.',
      line4: 'إذا لم تقم بهذا الطلب، تجاهل هذا البريد الإلكتروني.',
      regards: 'تحياتي,',
      team: 'فريق OpenLegaMa'
    },
    en: {
      title: 'Password Reset - OpenLegaMa',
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

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', maxWidth: '600px', margin: '0 auto', backgroundColor: '#f3f4f6', padding: '20px' }}>
      <div style={{ backgroundColor: '#1e293b', padding: '20px', textAlign: 'center', borderRadius: '8px 8px 0 0' }}>
        <h1 style={{ color: '#60a5fa', margin: 0, fontSize: '24px' }}>OpenLegaMa</h1>
      </div>

      <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '0 0 8px 8px' }}>
        <h2 style={{ color: '#1e293b', fontSize: '20px', marginBottom: '20px' }}>{t.title}</h2>

        <p style={{ fontSize: '16px', lineHeight: '1.5', color: '#374151' }}>{t.greeting}</p>
        <p style={{ fontSize: '16px', lineHeight: '1.5', color: '#374151', marginTop: '10px' }}>{t.line1}</p>

        <div style={{ backgroundColor: '#f9fafb', border: '2px solid #e5e7eb', borderRadius: '8px', padding: '20px', textAlign: 'center', margin: '20px 0' }}>
          <p style={{ fontSize: '18px', color: '#6b7280', marginBottom: '10px' }}>{t.line2}</p>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#1e293b', letterSpacing: '4px' }}>{code}</div>
        </div>

        <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '10px' }}>{t.line3}</p>
        <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '20px' }}>{t.line4}</p>

        <p style={{ fontSize: '16px', lineHeight: '1.5', color: '#374151' }}>{t.regards}</p>
        <p style={{ fontSize: '16px', fontWeight: 'bold', color: '#1e293b', marginTop: '5px' }}>{t.team}</p>
      </div>

      <div style={{ textAlign: 'center', marginTop: '20px', paddingTop: '20px', borderTop: '1px solid #e5e7eb' }}>
        <p style={{ fontSize: '12px', color: '#9ca3af' }}>© 2026 OpenLegaMa. Tous droits réservés.</p>
      </div>
    </div>
  );
};
