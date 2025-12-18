const nodemailer = require('nodemailer');
require('dotenv').config();

// Config for fake SMTP (Ethereal) or real Gmail
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.ethereal.email',
    port: 587,
    auth: {
        user: process.env.SMTP_USER || 'ethereal_user',
        pass: process.env.SMTP_PASS || 'ethereal_pass'
    }
});

exports.sendEmail = async (to, subject, htmlContent) => {
    try {
        const info = await transporter.sendMail({
            from: '"SubManager AI" <no-reply@submanager.com>',
            to: to,
            subject: subject,
            html: htmlContent
        });
        console.log("Message sent: %s", info.messageId);
        // If using Ethereal, log the preview URL
        console.log("Preview URL: %s", nodemailer.getTestMessageUrl(info));
    } catch (error) {
        console.error("Error sending email:", error);
    }
};