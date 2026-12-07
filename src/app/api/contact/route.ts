import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const type = body?.type === "trade" ? "trade" : "logistics";
    const name = String(body?.name || "").trim();
    const email = String(body?.email || "").trim();
    const company = String(body?.company || "").trim();
    const phone = String(body?.phone || "").trim();
    const message = String(body?.message || "").trim();

    if (!name || !email) {
      return NextResponse.json(
        { error: "성함 및 이메일은 필수 입력 항목입니다." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "올바른 이메일 형식을 입력해 주세요." },
        { status: 400 }
      );
    }

    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = Number(process.env.SMTP_PORT || 465);
    const smtpUser = process.env.SMTP_USER || process.env.GMAIL_USER;
    const smtpPass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASS;

    if (!smtpUser || !smtpPass) {
      return NextResponse.json(
        { error: "서버에 이메일 발송 설정(SMTP_USER/SMTP_PASS 또는 GMAIL_USER/GMAIL_APP_PASS)이 완료되지 않았습니다." },
        { status: 500 }
      );
    }

    const receiver =
      (type === "trade"
        ? process.env.RECEIVER_EMAIL_TRADE
        : process.env.RECEIVER_EMAIL_LOGISTICS) ||
      process.env.RECEIVER_EMAIL ||
      smtpUser;

    const shortTag = type === "trade" ? "무역" : "물류";
    const typeLabel = type === "trade" ? "무역 서비스 문의" : "물류 서비스 문의";
    const accentColor = type === "trade" ? "#FF6A00" : "#6A0DAD";

    const transporter = smtpHost
      ? nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: smtpPort === 465,
          auth: {
            user: smtpUser,
            pass: smtpPass,
          },
        })
      : nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: smtpUser,
            pass: smtpPass,
          },
        });

    await transporter.sendMail({
      from: `"BORA 홈페이지" <${smtpUser}>`,
      to: receiver,
      replyTo: email,
      subject: `[${shortTag}] ${company ? `${company} - ` : ""}${name}님의 문의`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
          <div style="background-color: ${accentColor}; color: #ffffff; padding: 24px; text-align: center;">
            <p style="margin: 0 0 4px 0; font-size: 11px; letter-spacing: 0.15em; opacity: 0.85;">BORA CONTACT POINT</p>
            <h2 style="margin: 0; font-size: 20px;">${typeLabel}</h2>
          </div>
          <div style="padding: 24px; color: #1f2937; line-height: 1.6;">
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #f3f4f6; font-weight: bold; width: 110px; color: #6b7280;">성함 및 직책</td>
                <td style="padding: 10px 0; border-bottom: 1px solid #f3f4f6;">${escapeHtml(name)}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #f3f4f6; font-weight: bold; color: #6b7280;">회사명</td>
                <td style="padding: 10px 0; border-bottom: 1px solid #f3f4f6;">${escapeHtml(company || "-")}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #f3f4f6; font-weight: bold; color: #6b7280;">연락처</td>
                <td style="padding: 10px 0; border-bottom: 1px solid #f3f4f6;">${escapeHtml(phone || "-")}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; border-bottom: 1px solid #f3f4f6; font-weight: bold; color: #6b7280;">이메일</td>
                <td style="padding: 10px 0; border-bottom: 1px solid #f3f4f6;"><a href="mailto:${escapeHtml(email)}" style="color: ${accentColor};">${escapeHtml(email)}</a></td>
              </tr>
            </table>
            <div style="background-color: #f9fafb; border-left: 4px solid ${accentColor}; padding: 16px; border-radius: 6px;">
              <p style="margin: 0 0 8px 0; font-weight: bold; color: ${accentColor}; font-size: 13px;">문의 내용</p>
              <p style="margin: 0; white-space: pre-wrap; font-size: 14px;">${escapeHtml(message || "(내용 없음)")}</p>
            </div>
          </div>
          <div style="background-color: #f9fafb; color: #9ca3af; padding: 14px; text-align: center; font-size: 11px;">
            본 메일은 BORA 홈페이지 문의하기 폼을 통해 자동 발송되었습니다. 답장 시 고객 이메일로 바로 회신됩니다.
          </div>
        </div>
      `,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Failed to send contact email:", err);
    return NextResponse.json(
      { error: "메일 발송 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." },
      { status: 500 }
    );
  }
}
