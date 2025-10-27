import React, { useState } from 'react';
import '../styles/global.css';

const Contact = () => {

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState({ text: '', type: '' });

  const onSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitMessage({ text: '', type: '' });

    try {
      const contactUsInformation = {
        name,
        email,
        message
      };

      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(contactUsInformation)
      });

      const data = await response.json();

      if (response.ok) {
        setSubmitMessage({
          text: data.message || 'Thank you for your message! We will get back to you soon.',
          type: 'success'
        });
        setName('');
        setEmail('');
        setMessage('');
      } else {
        setSubmitMessage({
          text: data.message || 'Failed to send message. Please try again.',
          type: 'error'
        });
      }
    } catch (error) {
      console.error('Error sending contact form:', error);
      setSubmitMessage({
        text: 'Network error. Please check your connection and try again.',
        type: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  }



  return (
    <main>
      <section className='contact_section'>
        <form onSubmit={onSubmit} className='contact_form'>
          <h2 className='contact_chat'>Let's chat!</h2>

          <div className="contact_input-box">
            <label htmlFor="name">Full Name</label>
            <input type="text"
              className="contact_field"
              placeholder=" Enter your name"
              value={name}
              onChange={e => setName(e.target.value)}
              required />
          </div>

          <div className="contact_input-box">
            <label htmlFor="email">Email</label>
            <input type="text"
              className="contact_field"
              placeholder=" Enter your email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required />
          </div>

          <div className="contact_input-box">
            <label htmlFor="message">Message</label><br />

            <textarea
              className="contact_field"
              placeholder=" Enter your message..."
              value={message}
              onChange={e => setMessage(e.target.value)}
              required />

          </div>

          <button
            type="submit"
            className='contact_button'
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Sending...' : 'Send Message'}
          </button>

          {/* Success/Error Message */}
          {submitMessage.text && (
            <div className={`contact_message ${submitMessage.type}`}>
              {submitMessage.text}
            </div>
          )}
        </form>
      </section>
    </main>
  )
}

export default Contact;