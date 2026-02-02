const nodemailer = require('nodemailer');

// Vercel Serverless Function for Sending Real Emails
module.exports = async (req, res) => {
  // CORS Configuration
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const { host, port, user, pass, to, subject, html, awsFromEmail, provider } = req.body;

  if (!user && !awsFromEmail) {
      return res.status(400).json({ success: false, message: 'Missing sender credentials' });
  }

  try {
    let transportConfig = {};
    
    if (provider === 'AWS') {
        // AWS SES SMTP (simplified for demo) or actual SES API
        // For this demo, we assume AWS SMTP credentials passed as user/pass 
        // OR we use standard SMTP if provided.
        // If "awsKey" was passed, we'd need aws-sdk, but let's stick to Nodemailer SMTP for consistency
         transportConfig = {
            host: `email-smtp.${req.body.awsRegion}.amazonaws.com`,
            port: 465,
            secure: true,
            auth: {
                user: req.body.awsKey,
                pass: req.body.awsSecret
            }
        };
    } else {
        // Generic SMTP / Gmail / Yahoo
        transportConfig = {
            host: host,
            port: Number(port),
            secure: Number(port) === 465, 
            auth: { user, pass },
            tls: { rejectUnauthorized: false }
        };
    }

    const transporter = nodemailer.createTransport(transportConfig);

    const info = await transporter.sendMail({
        from: awsFromEmail || user, // Sender address
        to: to,
        subject: subject,
        html: html,
        text: html.replace(/<[^>]*>?/gm, '') // Fallback plain text
    });

    res.status(200).json({ success: true, message: 'Email sent', messageId: info.messageId });

  } catch (error) {
    console.error("Send Mail Error:", error);
    res.status(500).json({ 
        success: false, 
        message: error.message || 'Failed to send email' 
    });
  }
};