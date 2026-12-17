MedAceUK website
================

Pages:
- index.html: welcome page
- application.html: UCAS three-question response submission form
- interviews.html: interview preparation dashboard, question practice and Mock Interview subsection
- tutoring.html: 1-to-1 tutoring booking page (60-minute sessions)
- lessons.html: lessons
- admin.html: login/register and administration

Tutoring booking integration:
The tutoring page includes the finished booking-page design and a clear calendar-connection placeholder.
It does not claim to show live availability or accept bookings until a booking provider is securely connected
to the tutor's Apple/iCloud calendar. Configure the booking provider's public scheduling page/embed URL
after verifying that busy events are checked and new bookings are written back to the calendar.

Important: do not publish fake availability or accept bookings until the calendar connection is tested.

UCAS submission note:
The Application page stores completed submissions in the Firestore collection "ucas_submissions".
An email delivery/notification workflow must be configured separately if feedback emails are to be sent automatically.

New UCAS submission email notifications
----------------------------------------
The Admin page already lists UCAS submissions and lets an admin update each
submission's status. A server-side Firebase Cloud Function has been added in
functions/ to email medaceuk@gmail.com when a new document is created in
ucas_submissions. The notification contains the student's name, email and
submission time, but not their answers.

Email delivery requires one-time deployment configuration; it cannot be
activated by editing the static website alone:
1. Confirm that the database used by claude.use('db') is the same Firebase
   project you will deploy Cloud Functions to, and that the collection is
   Firestore's ucas_submissions collection.
2. Install the Firebase CLI, sign in, and select that Firebase project from this
   website folder (firebase use --add; firebase.json is already provided).
   The function targets Node.js 24 - Node.js 20 was decommissioned by Google
   on 30 Oct 2026 and can no longer be deployed. Then run: cd functions && npm install
3. Create a Resend account and verify a sender domain/address you control.
   Do not use medaceuk@gmail.com as the From address unless Resend verifies it.
4. From the project folder, set the secret:
   firebase functions:secrets:set RESEND_API_KEY
5. Create functions/.env with EMAIL_FROM set to your verified sender, for
   example: EMAIL_FROM=MedAceUK <notifications@your-verified-domain.com>
   (Use your real verified domain; do not leave the example value.)
6. Deploy with: firebase deploy --only functions
7. Submit a test UCAS form and confirm that medaceuk@gmail.com receives the
   notification. Also check Firebase Functions logs and Resend's email log.

The function runs in europe-west2 and sends only after Firestore creates a
submission. Temporary email failures (Resend 5xx / rate limits) are retried
automatically; permanent ones (e.g. an unverified sender) are logged once. If the site's database is not a Firebase Firestore project, this
trigger will not receive the submissions and must instead be connected to the
actual database/backend before email notifications can work. Keep the Resend
API key server-side; never place it in application.html or any browser code.

Security reminder
-----------------
The pages write directly to the database from the browser, so access is only as
safe as your database rules. Make sure that:
- ucas_submissions: anyone may create, but only admins may read/update/delete
  (it holds students' names, emails and personal statements);
- answers: only admins may read or write (model answers);
- questions: only admins may write;
- reviews: public read is fine, but limit writes (field sizes, rating 1-5).

Code layout
-----------
Each page is self-contained (inline CSS/JS, no external files) and contains only
the code that page uses. Shared styling lives in the <style> block of each page;
if you change the header or colours, change them in all six pages.
