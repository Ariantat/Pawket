const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = null;
    this.initializeTransporter();
  }

  initializeTransporter() {
    // Gmail SMTP configuration
    const emailConfig = {
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER, 
        pass: process.env.EMAIL_PASS, 
      },
    };

    // For development, you can also use other services like Ethereal
    if (process.env.NODE_ENV === 'development' && !process.env.EMAIL_USER) {
      console.log('Email service not configured. Using console logging for development.');
      this.transporter = null;
      return;
    }

    try {
      this.transporter = nodemailer.createTransport(emailConfig);
      console.log('Email service initialized successfully');
    } catch (error) {
      console.error('Failed to initialize email service:', error.message);
      this.transporter = null;
    }
  }

  async sendPasswordResetEmail(userEmail, resetToken, userName = '') {
    const mailOptions = {
      from: {
        name: 'Pawcket Team',
        address: process.env.EMAIL_USER
      },
      to: userEmail,
      subject: 'Reset Your Pawcket Password',
      html: this.getPasswordResetTemplate(userName, resetToken),
      text: this.getPasswordResetTextTemplate(userName, resetToken),
    };

    return this.sendEmail(mailOptions);
  }

  async sendEmail(mailOptions) {
    if (!this.transporter) {
      console.log('Development Mode - Reset Token:', this.extractTokenFromContent(mailOptions.text));
      
      return {
        success: true,
        messageId: 'dev-' + Date.now(),
        message: 'Email logged to console (development mode)'
      };
    }

    try {
      const info = await this.transporter.sendMail(mailOptions);    
      return {
        success: true,
        messageId: info.messageId,
        message: 'Email sent successfully'
      };
    } catch (error) {
      console.error('Failed to send email:', error.message);
      console.log('Reset Token:', this.extractTokenFromContent(mailOptions.text));
      
      return {
        success: false,
        error: error.message,
        message: 'Failed to send email, but reset token is available in server logs'
      };
    }
  }

  extractTokenFromContent(textContent) {
    const tokenMatch = textContent.match(/Reset Token: ([a-f0-9]+)/i);
    return tokenMatch ? tokenMatch[1] : 'Not found';
  }

  getPasswordResetTemplate(userName, resetToken) {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Reset Your Pawcket Password</title>
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #F4C430; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .header h1 { color: white; margin: 0; font-size: 28px; }
            .content { background-color: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .token-box { background-color: #fff; border: 2px solid #F4C430; padding: 20px; margin: 20px 0; border-radius: 8px; text-align: center; }
            .token { font-family: 'Courier New', monospace; font-size: 32px; font-weight: bold; color: #8B4513; letter-spacing: 4px; }
            .button { display: inline-block; background-color: #F4C430; color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
            .warning { background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>Pawcket 🐾</h1>
            </div>
            <div class="content">
                <h2>Password Reset Request</h2>
                <p>Hello${userName ? ' ' + userName : ''},</p>
                <p>We received a request to reset your Pawcket account password. Use the 6-digit reset code below to set a new password:</p>
                
                <div class="token-box">
                    <p><strong>Your Reset Token:</strong></p>
                    <div class="token">${resetToken}</div>
                </div>
                
                <div class="warning">
                    <p><strong>Important:</strong> This reset token will expire in 15 minutes for security reasons.</p>
                </div>
                
                <p>If you didn't request this password reset, please ignore this email. Your password will remain unchanged.</p>
                
                <div class="footer">
                    <p>Best regards,<br>The Pawcket Team</p>
                    <p><small>This is an automated email. Please do not reply to this message.</small></p>
                </div>
            </div>
        </div>
    </body>
    </html>
    `;
  }

  getPasswordResetTextTemplate(userName, resetToken) {
    return `
🐾Pawcket - Password Reset Request

Hello${userName ? ' ' + userName : ''},

We received a request to reset your Pawcket account password.

Reset Code: ${resetToken}

IMPORTANT: This 6-digit code expires in 15 minutes.

If you didn't request this reset, please ignore this email.

Best regards,
The Pawcket Team

---
This is an automated email. Please do not reply.
    `;
  }

  // Test email configuration
  async testConnection() {
    if (!this.transporter) {
      return { success: false, message: 'Email service not configured' };
    }

    try {
      await this.transporter.verify();
      return { success: true, message: 'Email service is working correctly' };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }
}

module.exports = new EmailService();