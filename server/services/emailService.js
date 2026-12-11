const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  async sendEmail(options) {
    try {
      const mailOptions = {
        from: `"ShopVerse" <${process.env.SENDER_EMAIL}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
      };
      const info = await this.transporter.sendMail(mailOptions);
      console.log(`📧 Email sent: ${info.messageId}`);
      return info;
    } catch (error) {
      console.error(`❌ Email failed: ${error.message}`);
      // Don't throw - email failure shouldn't break the flow
    }
  }

  async sendVerificationEmail(user, token) {
    const verificationUrl = `${process.env.FRONTEND_URL}/verify-email/${token}`;
    const html = `
      <!DOCTYPE html>
      <html>
      <head><style>
        body { font-family: 'Segoe UI', sans-serif; background: #0a0a0f; color: #e0e0e0; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
        .card { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 16px; padding: 40px; border: 1px solid #2d2d5e; }
        .logo { font-size: 28px; font-weight: 800; background: linear-gradient(135deg, #667eea, #764ba2); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin-bottom: 24px; }
        h1 { color: #fff; font-size: 24px; margin-bottom: 16px; }
        p { color: #b0b0c0; line-height: 1.6; }
        .btn { display: inline-block; background: linear-gradient(135deg, #667eea, #764ba2); color: #fff !important; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; margin: 24px 0; }
        .footer { text-align: center; margin-top: 32px; color: #666; font-size: 12px; }
      </style></head>
      <body>
        <div class="container">
          <div class="card">
            <div class="logo">ShopVerse</div>
            <h1>Verify Your Email</h1>
            <p>Hi ${user.name},</p>
            <p>Welcome to ShopVerse! Please verify your email address to activate your account.</p>
            <a href="${verificationUrl}" class="btn">Verify Email Address</a>
            <p>This link expires in 24 hours. If you didn't create an account, please ignore this email.</p>
          </div>
          <div class="footer">© ${new Date().getFullYear()} ShopVerse. All rights reserved.</div>
        </div>
      </body>
      </html>
    `;
    await this.sendEmail({ to: user.email, subject: 'Verify Your Email - ShopVerse', html });
  }

  async sendPasswordResetEmail(user, token) {
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${token}`;
    const html = `
      <!DOCTYPE html>
      <html>
      <head><style>
        body { font-family: 'Segoe UI', sans-serif; background: #0a0a0f; color: #e0e0e0; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
        .card { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 16px; padding: 40px; border: 1px solid #2d2d5e; }
        .logo { font-size: 28px; font-weight: 800; background: linear-gradient(135deg, #667eea, #764ba2); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin-bottom: 24px; }
        h1 { color: #fff; font-size: 24px; margin-bottom: 16px; }
        p { color: #b0b0c0; line-height: 1.6; }
        .btn { display: inline-block; background: linear-gradient(135deg, #667eea, #764ba2); color: #fff !important; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; margin: 24px 0; }
        .footer { text-align: center; margin-top: 32px; color: #666; font-size: 12px; }
      </style></head>
      <body>
        <div class="container">
          <div class="card">
            <div class="logo">ShopVerse</div>
            <h1>Reset Your Password</h1>
            <p>Hi ${user.name},</p>
            <p>You requested a password reset. Click the button below to set a new password.</p>
            <a href="${resetUrl}" class="btn">Reset Password</a>
            <p>This link expires in 1 hour. If you didn't request a reset, please ignore this email.</p>
          </div>
          <div class="footer">© ${new Date().getFullYear()} ShopVerse. All rights reserved.</div>
        </div>
      </body>
      </html>
    `;
    await this.sendEmail({ to: user.email, subject: 'Password Reset - ShopVerse', html });
  }

  async sendOrderConfirmation(user, order) {
    const itemsHtml = order.items
      .map(
        (item) => `
      <tr>
        <td style="padding: 12px; border-bottom: 1px solid #2d2d5e;">${item.name}</td>
        <td style="padding: 12px; border-bottom: 1px solid #2d2d5e; text-align: center;">${item.quantity}</td>
        <td style="padding: 12px; border-bottom: 1px solid #2d2d5e; text-align: right;">$${(item.price * item.quantity).toFixed(2)}</td>
      </tr>
    `
      )
      .join('');

    const html = `
      <!DOCTYPE html>
      <html>
      <head><style>
        body { font-family: 'Segoe UI', sans-serif; background: #0a0a0f; color: #e0e0e0; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
        .card { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 16px; padding: 40px; border: 1px solid #2d2d5e; }
        .logo { font-size: 28px; font-weight: 800; background: linear-gradient(135deg, #667eea, #764ba2); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin-bottom: 24px; }
        h1 { color: #fff; font-size: 24px; margin-bottom: 16px; }
        p { color: #b0b0c0; line-height: 1.6; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th { background: #2d2d5e; padding: 12px; text-align: left; color: #fff; }
        .total { font-size: 20px; color: #667eea; font-weight: 700; margin-top: 16px; }
        .footer { text-align: center; margin-top: 32px; color: #666; font-size: 12px; }
      </style></head>
      <body>
        <div class="container">
          <div class="card">
            <div class="logo">ShopVerse</div>
            <h1>Order Confirmed! 🎉</h1>
            <p>Hi ${user.name},</p>
            <p>Your order <strong>#${order.orderNumber}</strong> has been confirmed!</p>
            <table>
              <thead><tr><th>Item</th><th style="text-align:center">Qty</th><th style="text-align:right">Price</th></tr></thead>
              <tbody>${itemsHtml}</tbody>
            </table>
            <p>Shipping: $${order.shippingCost.toFixed(2)}</p>
            <p>Tax: $${order.taxAmount.toFixed(2)}</p>
            <p class="total">Total: $${order.totalPrice.toFixed(2)}</p>
            <p>We'll send you a shipping confirmation once your order is on its way!</p>
          </div>
          <div class="footer">© ${new Date().getFullYear()} ShopVerse. All rights reserved.</div>
        </div>
      </body>
      </html>
    `;
    await this.sendEmail({ to: user.email, subject: `Order Confirmed #${order.orderNumber} - ShopVerse`, html });
  }

  async sendShippingNotification(user, order) {
    const html = `
      <!DOCTYPE html>
      <html>
      <head><style>
        body { font-family: 'Segoe UI', sans-serif; background: #0a0a0f; color: #e0e0e0; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
        .card { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 16px; padding: 40px; border: 1px solid #2d2d5e; }
        .logo { font-size: 28px; font-weight: 800; background: linear-gradient(135deg, #667eea, #764ba2); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin-bottom: 24px; }
        h1 { color: #fff; font-size: 24px; margin-bottom: 16px; }
        p { color: #b0b0c0; line-height: 1.6; }
        .tracking { background: #2d2d5e; border-radius: 8px; padding: 16px; margin: 20px 0; text-align: center; }
        .tracking-number { font-size: 18px; color: #667eea; font-weight: 700; }
        .footer { text-align: center; margin-top: 32px; color: #666; font-size: 12px; }
      </style></head>
      <body>
        <div class="container">
          <div class="card">
            <div class="logo">ShopVerse</div>
            <h1>Your Order Has Shipped! 📦</h1>
            <p>Hi ${user.name},</p>
            <p>Great news! Your order <strong>#${order.orderNumber}</strong> is on its way!</p>
            ${order.trackingNumber ? `<div class="tracking"><p>Tracking Number</p><p class="tracking-number">${order.trackingNumber}</p></div>` : ''}
            ${order.estimatedDelivery ? `<p>Estimated delivery: <strong>${new Date(order.estimatedDelivery).toLocaleDateString()}</strong></p>` : ''}
          </div>
          <div class="footer">© ${new Date().getFullYear()} ShopVerse. All rights reserved.</div>
        </div>
      </body>
      </html>
    `;
    await this.sendEmail({ to: user.email, subject: `Order Shipped #${order.orderNumber} - ShopVerse`, html });
  }
}

module.exports = new EmailService();
