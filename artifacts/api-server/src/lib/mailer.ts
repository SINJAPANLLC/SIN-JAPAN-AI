import nodemailer from "nodemailer";

const FROM = process.env.SMTP_FROM || process.env.SMTP_USER || "noreply@sinjapanai.com";
const ADMIN_EMAIL = "info@sinjapanai.com";
const BRAND_NAME = "SIN JAPAN AI";
const BRAND_URL = "https://sinjapanai.com";
const SUPPORT_EMAIL = "info@sinjapanai.com";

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

function brandedHtml(title: string, preheader: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Helvetica,Arial,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;">${preheader}</div>
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;padding:40px 20px;">
  <tr><td align="center">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
      <!-- Header -->
      <tr>
        <td style="background:#000;border-radius:16px 16px 0 0;padding:28px 36px;">
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td>
                <span style="color:#fff;font-size:18px;font-weight:900;letter-spacing:-0.02em;">${BRAND_NAME}</span>
              </td>
              <td align="right">
                <span style="color:rgba(255,255,255,0.4);font-size:11px;">${BRAND_URL}</span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
      <!-- Body -->
      <tr>
        <td style="background:#fff;padding:36px 36px 28px;border-left:1px solid #ebebeb;border-right:1px solid #ebebeb;">
          ${body}
        </td>
      </tr>
      <!-- Footer -->
      <tr>
        <td style="background:#f9f9f9;border-radius:0 0 16px 16px;padding:20px 36px;border:1px solid #ebebeb;border-top:0;">
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td>
                <p style="font-size:11px;color:#aaa;margin:0;line-height:1.7;">
                  ${BRAND_NAME} LLC &nbsp;|&nbsp; <a href="mailto:${SUPPORT_EMAIL}" style="color:#aaa;">${SUPPORT_EMAIL}</a><br>
                  <a href="${BRAND_URL}/privacy" style="color:#aaa;text-decoration:none;">プライバシーポリシー</a> &nbsp;|&nbsp;
                  <a href="${BRAND_URL}/terms" style="color:#aaa;text-decoration:none;">利用規約</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

function ctaButton(text: string, url: string): string {
  return `<a href="${url}" style="display:inline-block;background:#000;color:#fff;text-decoration:none;padding:13px 28px;border-radius:10px;font-size:14px;font-weight:600;letter-spacing:0.01em;">${text}</a>`;
}

function divider(): string {
  return `<hr style="border:0;border-top:1px solid #ebebeb;margin:28px 0;">`;
}

// ── Password Reset ───────────────────────────────────────────────

export async function sendPasswordResetEmail(to: string, resetUrl: string, lang = "ja"): Promise<void> {
  const subjects: Record<string, string> = {
    ja: `【${BRAND_NAME}】パスワード再設定`,
    en: `[${BRAND_NAME}] Password Reset`,
    zh: `【${BRAND_NAME}】重置密码`,
    ko: `【${BRAND_NAME}】비밀번호 재설정`,
  };
  const subject = subjects[lang] ?? subjects.ja;

  const body = `
<p style="font-size:22px;font-weight:800;color:#000;margin:0 0 6px;">パスワード再設定</p>
<p style="font-size:14px;color:#666;margin:0 0 28px;">パスワード再設定のリクエストを受け付けました。</p>
<p style="font-size:14px;color:#333;line-height:1.75;margin:0 0 28px;">
  以下のボタンをクリックして、新しいパスワードを設定してください。<br>
  このリンクは <strong>1時間</strong> 有効です。
</p>
${ctaButton("パスワードを再設定する", resetUrl)}
${divider()}
<p style="font-size:12px;color:#aaa;line-height:1.6;margin:0;">
  このメールに心当たりがない場合は、無視してください。<br>
  リンク: <a href="${resetUrl}" style="color:#aaa;word-break:break-all;">${resetUrl}</a>
</p>`;

  const transport = createTransport();
  await transport.sendMail({
    from: `${BRAND_NAME} <${FROM}>`,
    to,
    subject,
    html: brandedHtml(subject, "パスワード再設定リンクをお送りします", body),
  });
}

// ── Contact: User Confirmation ───────────────────────────────────

export async function sendContactConfirmation(
  to: string,
  subject: string,
  ticketId: number,
  category: string,
  messageBody: string
): Promise<void> {
  const emailSubject = `【${BRAND_NAME}】お問い合わせを受け付けました（#${ticketId}）`;

  const body = `
<p style="font-size:22px;font-weight:800;color:#000;margin:0 0 6px;">お問い合わせを受け付けました</p>
<p style="font-size:14px;color:#666;margin:0 0 28px;">お問い合わせありがとうございます。</p>
<p style="font-size:14px;color:#333;line-height:1.75;margin:0 0 24px;">
  以下の内容でお問い合わせを受け付けました。<br>
  担当者が確認次第、<strong>1〜3営業日以内</strong>にご連絡いたします。
</p>
<div style="background:#f9f9f9;border:1px solid #ebebeb;border-radius:12px;padding:20px 24px;margin-bottom:28px;">
  <table cellpadding="0" cellspacing="0" width="100%">
    <tr>
      <td style="font-size:12px;color:#999;padding-bottom:6px;width:100px;">受付番号</td>
      <td style="font-size:14px;font-weight:600;color:#000;padding-bottom:6px;">#${ticketId}</td>
    </tr>
    <tr>
      <td style="font-size:12px;color:#999;padding-bottom:6px;">件名</td>
      <td style="font-size:14px;color:#333;padding-bottom:6px;">${subject}</td>
    </tr>
    <tr>
      <td style="font-size:12px;color:#999;padding-bottom:6px;">カテゴリ</td>
      <td style="font-size:14px;color:#333;padding-bottom:6px;">${category}</td>
    </tr>
    <tr>
      <td style="font-size:12px;color:#999;vertical-align:top;padding-top:2px;">内容</td>
      <td style="font-size:13px;color:#555;line-height:1.7;">${messageBody.slice(0, 200).replace(/\n/g, "<br>")}${messageBody.length > 200 ? "..." : ""}</td>
    </tr>
  </table>
</div>
${ctaButton("ヘルプセンターを見る", `${BRAND_URL}/help`)}
${divider()}
<p style="font-size:12px;color:#aaa;line-height:1.6;margin:0;">
  このメールはお問い合わせ受付の自動送信です。返信はできません。<br>
  直接のご連絡は <a href="mailto:${SUPPORT_EMAIL}" style="color:#aaa;">${SUPPORT_EMAIL}</a> まで。
</p>`;

  const transport = createTransport();
  await transport.sendMail({
    from: `${BRAND_NAME} <${FROM}>`,
    to,
    subject: emailSubject,
    html: brandedHtml(emailSubject, `お問い合わせ #${ticketId} を受け付けました`, body),
  });
}

// ── Contact: Admin Notification ──────────────────────────────────

export async function sendAdminContactNotification(
  fromEmail: string,
  subject: string,
  category: string,
  messageBody: string,
  ticketId: number
): Promise<void> {
  const emailSubject = `[サポート] 新しいお問い合わせ #${ticketId}：${subject}`;
  const adminUrl = `${BRAND_URL}/admin/support`;

  const body = `
<p style="font-size:22px;font-weight:800;color:#000;margin:0 0 6px;">新しいお問い合わせ</p>
<p style="font-size:14px;color:#666;margin:0 0 28px;">ユーザーからお問い合わせが届きました。</p>
<div style="background:#f9f9f9;border:1px solid #ebebeb;border-radius:12px;padding:20px 24px;margin-bottom:24px;">
  <table cellpadding="0" cellspacing="0" width="100%">
    <tr>
      <td style="font-size:12px;color:#999;padding-bottom:8px;width:100px;">受付番号</td>
      <td style="font-size:14px;font-weight:700;color:#000;padding-bottom:8px;">#${ticketId}</td>
    </tr>
    <tr>
      <td style="font-size:12px;color:#999;padding-bottom:8px;">送信元</td>
      <td style="font-size:14px;color:#333;padding-bottom:8px;"><a href="mailto:${fromEmail}" style="color:#000;">${fromEmail}</a></td>
    </tr>
    <tr>
      <td style="font-size:12px;color:#999;padding-bottom:8px;">件名</td>
      <td style="font-size:14px;color:#333;padding-bottom:8px;">${subject}</td>
    </tr>
    <tr>
      <td style="font-size:12px;color:#999;padding-bottom:8px;">カテゴリ</td>
      <td style="font-size:14px;color:#333;padding-bottom:8px;">${category}</td>
    </tr>
    <tr>
      <td style="font-size:12px;color:#999;vertical-align:top;padding-top:2px;">内容</td>
      <td style="font-size:13px;color:#555;line-height:1.7;">${messageBody.replace(/\n/g, "<br>")}</td>
    </tr>
  </table>
</div>
${ctaButton("管理画面で確認する", adminUrl)}`;

  const transport = createTransport();
  await transport.sendMail({
    from: `${BRAND_NAME} <${FROM}>`,
    to: ADMIN_EMAIL,
    replyTo: fromEmail,
    subject: emailSubject,
    html: brandedHtml(emailSubject, `新しいお問い合わせ #${ticketId}`, body),
  });
}

// ── Announcement Email (Broadcast) ───────────────────────────────

export async function sendAnnouncementEmail(
  recipients: string[],
  annTitle: string,
  annBody: string,
  ctaUrl?: string,
  ctaText?: string
): Promise<{ sent: number; failed: number }> {
  if (recipients.length === 0) return { sent: 0, failed: 0 };

  const emailSubject = `【${BRAND_NAME}】${annTitle}`;

  const body = `
<p style="font-size:22px;font-weight:800;color:#000;margin:0 0 6px;">${annTitle}</p>
<p style="font-size:14px;color:#333;line-height:1.75;margin:0 0 28px;white-space:pre-wrap;">${annBody.replace(/\n/g, "<br>")}</p>
${ctaUrl ? ctaButton(ctaText || "詳細を確認する", ctaUrl) + "<br><br>" : ""}
${divider()}
<p style="font-size:12px;color:#aaa;line-height:1.6;margin:0;">
  このメールは ${BRAND_NAME} からの公式お知らせです。<br>
  配信停止をご希望の場合は <a href="${BRAND_URL}/settings" style="color:#aaa;">設定ページ</a> からお手続きください。
</p>`;

  const html = brandedHtml(emailSubject, annTitle, body);
  const transport = createTransport();

  let sent = 0;
  let failed = 0;

  for (const to of recipients) {
    try {
      await transport.sendMail({ from: `${BRAND_NAME} <${FROM}>`, to, subject: emailSubject, html });
      sent++;
    } catch {
      failed++;
    }
  }

  return { sent, failed };
}

// ── Support Reply (admin → user) ─────────────────────────────────

export async function sendSupportReply(
  to: string,
  ticketId: number,
  subject: string,
  replyContent: string
): Promise<void> {
  const emailSubject = `【${BRAND_NAME}】Re: ${subject} (#${ticketId})`;

  const body = `
<p style="font-size:22px;font-weight:800;color:#000;margin:0 0 6px;">サポートからの返信</p>
<p style="font-size:14px;color:#666;margin:0 0 4px;">お問い合わせ #${ticketId} に対する返信です。</p>
${divider()}
<p style="font-size:14px;color:#333;line-height:1.75;white-space:pre-wrap;">${replyContent.replace(/\n/g, "<br>")}</p>
${divider()}
${ctaButton("ヘルプセンターを見る", `${BRAND_URL}/help`)}
<br>
<p style="font-size:12px;color:#aaa;margin-top:16px;line-height:1.6;">
  ご不明な点は <a href="mailto:${SUPPORT_EMAIL}" style="color:#aaa;">${SUPPORT_EMAIL}</a> までお問い合わせください。
</p>`;

  const transport = createTransport();
  await transport.sendMail({
    from: `${BRAND_NAME} サポート <${FROM}>`,
    to,
    subject: emailSubject,
    html: brandedHtml(emailSubject, `お問い合わせ #${ticketId} に対する返信です`, body),
  });
}
