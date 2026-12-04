// The booking confirmation email: right details, and user-written text
// (names, venue names) can't inject HTML into the email.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, emailMode } from '../src/lib/email.js';
import { bookingConfirmedEmail } from '../src/lib/bookingEmails.js';

const booking = {
  id: 'cmbooking000000000000001',
  date: new Date('2026-12-04T00:00:00Z'),
  startHour: 18,
  endHour: 20,
  totalAmount: 180000,
  razorpayPaymentId: 'pay_mock_abc123',
  user: { name: 'Asha Menon', email: 'asha@example.com' },
  court: {
    name: '5-a-side Turf',
    sport: 'FOOTBALL',
    venue: { name: 'Kickoff Arena <script>alert(1)</script>', address: 'Near Edappally Metro, Edappally, Kochi', city: 'Kochi' },
  },
};

describe('escapeHtml', () => {
  it('escapes the five special characters', () => {
    assert.equal(escapeHtml(`<a href="x">Tom & 'Jerry'</a>`), '&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/a&gt;');
  });
  it('turns null/undefined into an empty string', () => {
    assert.equal(escapeHtml(undefined), '');
    assert.equal(escapeHtml(null), '');
  });
});

describe('booking confirmation email', () => {
  const email = bookingConfirmedEmail(booking);

  it('tests run without sending real email', () => assert.equal(emailMode, 'console'));

  it('subject names the venue, day and start time', () => {
    assert.match(email.subject, /^Booking confirmed: Kickoff Arena/);
    assert.match(email.subject, /4 December 2026 at 6 PM$/);
  });

  it('plain-text version has the key details', () => {
    assert.match(email.text, /^Hi Asha,/);
    assert.match(email.text, /When: Friday, 4 December 2026, 6 PM – 8 PM \(2 hours\)/);
    assert.match(email.text, /Amount paid: ₹1,800/);
    assert.match(email.text, /Payment ID: pay_mock_abc123/);
    assert.match(email.text, /https:\/\/turfspot\.test\/bookings\/cmbooking000000000000001/);
  });

  it('does not repeat the city when the address already contains it', () => {
    assert.match(email.text, /Address: Near Edappally Metro, Edappally, Kochi\n/);
  });

  it('labels demo payments so nobody thinks real money was taken', () => {
    assert.match(email.text, /demo payment, no real money/);
  });

  it('escapes HTML from user-written text', () => {
    assert.equal(email.html.includes('<script>'), false);
    assert.match(email.html, /Kickoff Arena &lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  });

  it('has a View booking button linking to the booking', () => {
    assert.match(email.html, /<a href="https:\/\/turfspot\.test\/bookings\/cmbooking000000000000001"[^>]*>View booking<\/a>/);
  });
});
