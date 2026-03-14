import nodemailer from "nodemailer";

function createTransport() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.hostinger.com",
    port: Number(process.env.SMTP_PORT) || 465,
    secure: (Number(process.env.SMTP_PORT) || 465) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

export async function sendPasswordResetEmail(
  to: string,
  resetUrl: string,
  lang: string = "ja"
): Promise<void> {
  const from = process.env.SMTP_FROM || process.env.SMTP_USER || "noreply@sinjapan.jp";

  const subjects: Record<string, string> = {
    ja: "【SIN JAPAN AI】パスワード再設定",
    en: "[SIN JAPAN AI] Password Reset",
    zh: "【SIN JAPAN AI】重置密码",
    ko: "【SIN JAPAN AI】비밀번호 재설정",
    default: "[SIN JAPAN AI] Password Reset",
  };

  const subject = subjects[lang] || subjects.default;

  const htmlBody = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f9f9f9; margin: 0; padding: 40px 20px;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 480px; margin: 0 auto;">
    <tr>
      <td style="background: #ffffff; border-radius: 16px; padding: 40px; box-shadow: 0 1px 4px rgba(0,0,0,0.06);">
        <p style="font-size: 22px; font-weight: 700; color: #000; margin: 0 0 8px;">SIN JAPAN AI</p>
        <p style="font-size: 15px; color: #555; margin: 0 0 28px;">パスワード再設定のご案内</p>
        <p style="font-size: 14px; color: #333; line-height: 1.7; margin: 0 0 24px;">
          以下のボタンをクリックして、新しいパスワードを設定してください。<br>
          このリンクは <strong>1時間</strong> 有効です。
        </p>
        <a href="${resetUrl}" style="display: inline-block; background: #000; color: #fff; text-decoration: none; padding: 14px 32px; border-radius: 10px; font-size: 14px; font-weight: 600;">
          パスワードを再設定する
        </a>
        <p style="font-size: 12px; color: #aaa; margin: 28px 0 0; line-height: 1.6;">
          このメールに心当たりがない場合は、無視してください。<br>
          リンク: <a href="${resetUrl}" style="color: #aaa;">${resetUrl}</a>
        </p>
      </td>
    </tr>
  </table>
</body>
</html>
`;

  const transport = createTransport();
  await transport.sendMail({
    from: `SIN JAPAN AI <${from}>`,
    to,
    subject,
    html: htmlBody,
  });
}
