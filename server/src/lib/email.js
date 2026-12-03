import { writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { env, isProd } from './env.js';

// Sending email. One function, three modes (like payments):
//   brevo    - BREVO_API_KEY + EMAIL_FROM set: real email through Brevo's HTTPS API
//              (HTTPS, not SMTP, because Render's free plan blocks SMTP ports)
//   console  - development without a key: the email is printed in the terminal and
//              the HTML is saved to a temp file you can open in the browser
//   disabled - production without a key: nothing is sent (a warning is logged)
export const emailMode = env.BREVO_API_KEY ? 'brevo' : isProd ? 'disabled' : 'console';

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

// to = { email, name }. Throws if Brevo rejects the email; callers decide what that means.
export async function sendEmail({ to, subject, html, text, tag }) {
  if (emailMode === 'disabled') {
    console.warn(`✉️  Email disabled (no BREVO_API_KEY): not sent "${subject}" to ${to.email}`);
    return { sent: false };
  }

  if (emailMode === 'console') {
    const file = join(tmpdir(), `turfspot-email-${Date.now()}.html`);
    await writeFile(file, html, 'utf8');
    console.log(`\n✉️  [email preview] To: ${to.name} <${to.email}>\n   Subject: ${subject}\n${text.replace(/^/gm, '   | ')}\n   HTML preview: ${file}\n`);
    return { sent: false, preview: file };
  }

  const res = await fetch(BREVO_URL, {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: env.EMAIL_FROM_NAME, email: env.EMAIL_FROM },
      to: [{ email: to.email, name: to.name }],
      subject,
      htmlContent: html,
      textContent: text,
      ...(tag && { tags: [tag] }),
    }),
    signal: AbortSignal.timeout(10_000), // never hang a request on a slow email API
  });
  if (!res.ok) {
    throw new Error(`Brevo answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  const { messageId } = await res.json();
  return { sent: true, messageId };
}

// Text from users (names, venue names) goes into HTML: escape it
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
