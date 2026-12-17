const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { defineSecret, defineString } = require('firebase-functions/params');

const resendApiKey = defineSecret('RESEND_API_KEY');
const emailFrom = defineString('EMAIL_FROM');
const NOTIFICATION_RECIPIENT = 'medaceuk@gmail.com';

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);

// Collapse whitespace/control characters and cap the length so a student can't
// inject line breaks into the subject or send an enormous "name".
const cleanLine = (value, max) => String(value ?? '').replace(/[\u0000-\u001f\u007f\s]+/g, ' ').trim().slice(0, max);

exports.notifyNewUcasSubmission = onDocumentCreated(
  {
    document: 'ucas_submissions/{submissionId}',
    secrets: [resendApiKey],
    region: 'europe-west2',
    retry: true,        // temporary failures (Resend 5xx / rate limit) are retried automatically
    maxInstances: 5     // caps cost and email volume if the form is ever spammed
  },
  async event => {
    const submission = event.data && event.data.data();
    if (!submission) return;

    const studentName = cleanLine(submission.name, 120) || 'A student';
    const studentEmail = cleanLine(submission.email, 254);
    const timestamp = Number(submission.submittedAt);
    const submittedAt = Number.isFinite(timestamp) && timestamp > 0
      ? new Date(timestamp).toLocaleString('en-GB', { timeZone: 'Europe/London' })
      : 'Time not recorded';

    const text = [
      'A new UCAS response submission has been received on MedAceUK.',
      '',
      `Student: ${studentName}`,
      `Email: ${studentEmail || 'Not provided'}`,
      `Submitted: ${submittedAt}`,
      '',
      'Sign in to the MedAceUK website and open Admin to review all three answers.',
      'Student answers are not included in this notification email.'
    ].join('\n');
    const html = `
      <div style="font-family:Arial,sans-serif;line-height:1.6;color:#172b35;max-width:600px">
        <h2 style="color:#12665d">New UCAS submission received</h2>
        <p>A student has submitted their three UCAS question responses on MedAceUK.</p>
        <p><strong>Student:</strong> ${escapeHtml(studentName)}<br>
        <strong>Email:</strong> ${escapeHtml(studentEmail) || 'Not provided'}<br>
        <strong>Submitted:</strong> ${escapeHtml(submittedAt)}</p>
        <p>Sign in to the MedAceUK website and open the <strong>Admin</strong> page to review all three answers.</p>
        <p style="color:#667">For student privacy, their answers are not included in this notification email.</p>
      </div>`;

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey.value()}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: emailFrom.value(),
        to: [NOTIFICATION_RECIPIENT],
        subject: `New UCAS submission — ${studentName}`,
        text,
        html
      }),
      signal: AbortSignal.timeout(15000)
    });

    if (!response.ok) {
      const details = await response.text();
      console.error('Resend notification failed:', response.status, details);
      // Only retry when trying again can help; a 4xx (bad key/sender) would just loop.
      if (response.status >= 500 || response.status === 429) {
        throw new Error(`Email notification failed with status ${response.status}`);
      }
      return;
    }

    console.log(`UCAS notification sent for submission ${event.params.submissionId}`);
  }
);
