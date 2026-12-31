import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailerService {
  async sendPasswordResetEmail(
    email: string,
    resetLink: string,
  ): Promise<void> {
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const from = process.env.SMTP_FROM;

    if (!host || !port || !user || !pass || !from) {
      throw new Error('SMTP configuration is incomplete');
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user,
        pass,
      },
    });

    await transporter.sendMail({
      from,
      to: email,
      subject: 'Reset Your GAF Executive Laundry Password',

      text: `
Hello,

We received a request to reset your GAF Executive Laundry account password.

Use the link below to create a new password:

${resetLink}

This link expires in 30 minutes and can only be used once.

If you did not request this password reset, you can ignore this email.

GAF Executive Laundry
Fresh Clothes. Spotless Spaces. Everyday Style.
      `,

      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Password Reset</title>
</head>

<body style="
  margin:0;
  padding:30px 15px;
  background:#f5f6f8;
  font-family:Arial,sans-serif;
">

  <div style="
    max-width:520px;
    margin:auto;
    background:#ffffff;
    border:1px solid #e8eaed;
    padding:35px;
  ">

    <h2 style="
      color:#14283f;
      margin-bottom:5px;
    ">
      GAF EXECUTIVE LAUNDRY
    </h2>

    <p style="
      color:#b69a5c;
      font-size:12px;
      letter-spacing:1px;
    ">
      FRESH CLOTHES. SPOTLESS SPACES. EVERYDAY STYLE.
    </p>

    <hr style="
      border:none;
      border-top:1px solid #eeeeee;
      margin:25px 0;
    ">

    <h2 style="color:#14283f;">
      Reset your password
    </h2>

    <p style="
      color:#59636f;
      line-height:1.7;
    ">
      We received a request to reset your account password.
      Click the button below to create a new password.
    </p>

    <div style="margin:30px 0;">

      <a href="${resetLink}" style="
        display:inline-block;
        padding:15px 28px;
        background:#14283f;
        color:#ffffff;
        text-decoration:none;
        font-weight:bold;
      ">
        RESET PASSWORD
      </a>

    </div>

    <p style="
      color:#59636f;
      line-height:1.7;
      font-size:13px;
    ">
      This link expires in 30 minutes and can only be used once.
    </p>

    <p style="
      color:#59636f;
      line-height:1.7;
      font-size:13px;
    ">
      If you did not request this reset, you can safely ignore this email.
    </p>

    <hr style="
      border:none;
      border-top:1px solid #eeeeee;
      margin:25px 0;
    ">

    <p style="
      color:#8a929b;
      font-size:12px;
    ">
      GAF Executive Laundry<br>
      Madina Astro Turf, near Transformer, Accra, Ghana.
    </p>

  </div>

</body>
</html>
      `,
    });
  }
}
