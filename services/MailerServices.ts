import nodemailer from 'nodemailer';

export const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.GMAIL_EMAIL, // your Gmail address
        pass: process.env.GMAIL_APP_PASSWORD, // your Gmail App Password
    },
});

export async function sendVerificationEmail(toEmail: string, token: string, frontend_base_url: string): Promise<void> {
    const subject = 'Email Verification';
    const verificationLink = `${frontend_base_url}/verify-email?token=${token}`;
    const html = `
        <p>Please verify your email by clicking the link below:</p>
        <a href="${verificationLink}">Verify Email</a>
    `;

    const mailOptions = {
        from: `"Take Zone" <${process.env.GMAIL_EMAIL}>`,
        to: toEmail, // ✅ corrected field
        subject,
        html,
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`Email sent to ${toEmail}`);
    } catch (error) {
        console.error("Error sending email:", error);
        throw new Error("Failed to send email");
    }
}
