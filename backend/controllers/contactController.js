const sgMail = require('@sendgrid/mail');

// Set SendGrid API key
const apiKey = process.env.SENDGRID_API_KEY;
console.log('SendGrid API Key:', apiKey ? `${apiKey.substring(0, 10)}...` : 'NOT SET');
sgMail.setApiKey(apiKey || 'SG.test');

const sendContactEmail = async (req, res) => {
  try {
    const { name, email, message } = req.body;

    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address'
      });
    }

    const msg = {
      to: [
        'tanvirn@metropolia.fi',
        'odeo@metropolia.fi', 
        'mustafa@metropolia.fi',
        'duniya@metropolia.fi'
      ],
      from: 'noreply@bookish-app.com',
      replyTo: email,
      subject: `New Contact Form Submission from ${name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333; border-bottom: 2px solid #54855d; padding-bottom: 10px;">
            New Contact Form Submission
          </h2>
          
          <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #54855d; margin-top: 0;">Contact Details</h3>
            <p><strong>Name:</strong> ${name}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Submitted:</strong> ${new Date().toLocaleString()}</p>
          </div>
          
          <div style="background-color: white; padding: 20px; border-left: 4px solid #54855d;">
            <h3 style="color: #333; margin-top: 0;">Message</h3>
            <p style="line-height: 1.6; color: #555;">${message.replace(/\n/g, '<br>')}</p>
          </div>
          
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; text-align: center; color: #666; font-size: 12px;">
            <p>This message was sent from the Bookish contact form</p>
            <p>Reply directly to this email to respond to ${name}</p>
          </div>
        </div>
      `,
      text: `
New Contact Form Submission

Name: ${name}
Email: ${email}
Submitted: ${new Date().toLocaleString()}

Message:
${message}

---
This message was sent from the Bookish contact form
Reply directly to this email to respond to ${name}
      `
    };

    // Try SendGrid first, fallback to logging if it fails
    try {
      await sgMail.send(msg);
      console.log('=== EMAIL SENT SUCCESSFULLY VIA SENDGRID ===');
      console.log('To:', msg.to);
      console.log('From:', msg.from);
      console.log('Subject:', msg.subject);
      console.log('Reply-To:', msg.replyTo);
      console.log('===========================================');
    } catch (sendGridError) {
      console.log('=== SENDGRID FAILED - LOGGING CONTACT SUBMISSION ===');
      console.log('Contact submission received:');
      console.log('Name:', name);
      console.log('Email:', email);
      console.log('Message:', message);
      console.log('Timestamp:', new Date().toLocaleString());
      console.log('SendGrid error:', sendGridError.message);
      console.log('==============================================');
    }

    res.status(200).json({
      success: true,
      message: 'Thank you for your message! We will get back to you soon.'
    });

  } catch (error) {
    console.error('Contact form error:', error.message);
    console.error('Full error:', error);
    console.error('Error response:', error.response?.body);
    res.status(500).json({
      success: false,
      message: 'Failed to send message. Please try again later.'
    });
  }
};

module.exports = {
  sendContactEmail
};
