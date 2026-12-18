require('dotenv').config();
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  tls:{rejectUnauthorized:false},
  auth: {
    type: 'OAuth2',
    user: process.env.EMAIL_USER,
    clientId: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
    refreshToken: process.env.REFRESH_TOKEN,
  },
});

// Verify the connection configuration
transporter.verify((error, success) => {
  if (error) {
    console.error('Error connecting to email server:', error);
  } else {
    console.log('Email server is ready to send messages');
  }
});

// Function to send email
const sendEmail = async (to, subject, text, html) => {
  try {
    const info = await transporter.sendMail({
      from: `"banking project" <${process.env.EMAIL_USER}>`, // sender address
      to, // list of receivers
      subject, // Subject line
      text, // plain text body
      html, // html body
    });

    console.log('Message sent: %s', info.messageId);
    console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
  } catch (error) {
    console.error('Error sending email:', error);
  }
};


async function sendRegistertionEmail(userEmail,Name) {
    const subject = 'Welcome to Our Banking Project';
    const text = `Hello ${Name},\n\nThank you for registering with our banking project. We are excited to have you on board!`;
    const html = `<p>Hello ${Name},</p><p>Thank you for registering with our banking project. We are excited to have you on board!</p>`;
    await sendEmail(userEmail, subject, text, html);
}

async function sendTransactionEmail(userEmail,Name,amount,toaccount) {
  const subject = 'Transaction Notification';
  const text = `Hello ${Name},\n\nYou have successfully transferred ${amount} to account  ${toaccount}.`;
  const html = `<p>Hello ${Name},</p><p>You have successfully transferred ${amount} to account ${toaccount}.</p>`;
  await sendEmail(userEmail, subject, text, html);
}

async function sendTransactionFailedEmail(userEmail,Name,amount,toaccount) {
  const subject = 'Transaction Failed Notification';
  const text = `Hello ${Name},\n\nYour transaction of ${amount} to account ${toaccount} has failed. Please check your account balance and try again.`;
  const html = `<p>Hello ${Name},</p><p>Your transaction of ${amount} to account ${toaccount} has failed. Please check your account balance and try again.</p>`;
  await sendEmail(userEmail, subject, text, html);
}

module.exports = { sendEmail, sendRegistertionEmail, sendTransactionEmail, sendTransactionFailedEmail };