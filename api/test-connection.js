const nodemailer = require('nodemailer');

// Vercel Serverless Function
module.exports = async (req, res) => {
  // CORS Configuration
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const { host, port, user, pass, provider, secure } = req.body;

  if (!user || !pass) {
    return res.status(400).json({ success: false, message: 'Missing credentials' });
  }

  try {
    // Create a reusable transporter object using the default SMTP transport
    const transporter = nodemailer.createTransport({
      host: host,
      port: Number(port),
      secure: Number(port) === 465, // true for 465, false for other ports
      auth: {
        user: user,
        pass: pass,
      },
      tls: {
        // Do not fail on invalid certs (common for self-hosted SMTP)
        rejectUnauthorized: false
      },
      connectionTimeout: 10000, // 10 seconds
    });

    // verify connection configuration
    await new Promise((resolve, reject) => {
        transporter.verify(function (error, success) {
            if (error) {
                reject(error);
            } else {
                resolve(success);
            }
        });
    });

    res.status(200).json({ success: true, message: 'Connection established successfully' });

  } catch (error) {
    console.error("SMTP Error:", error);
    res.status(500).json({ 
        success: false, 
        message: error.message || 'Failed to connect to SMTP server' 
    });
  }
};