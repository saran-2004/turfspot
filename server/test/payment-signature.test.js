// Payment signatures: HMAC_SHA256(orderId|paymentId, secret). Only a correctly
// signed payment may confirm a booking; anything else is rejected.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isValidPaymentSignature, paymentMode, signPayment } from '../src/lib/razorpay.js';

const order = 'order_mock_1234567890ab';
const payment = 'pay_mock_abcdef123456';

describe('payment signatures', () => {
  it('runs in mock mode when there are no Razorpay keys (development/tests)', () => {
    assert.equal(paymentMode, 'mock');
  });

  it('a signature is a 64-character hex HMAC and the same every time', () => {
    const sig = signPayment(order, payment);
    assert.match(sig, /^[0-9a-f]{64}$/);
    assert.equal(signPayment(order, payment), sig);
  });

  it('accepts the correct signature', () => {
    assert.equal(isValidPaymentSignature(order, payment, signPayment(order, payment)), true);
  });

  it('rejects a signature made for a different payment (replaying another payment)', () => {
    const other = signPayment(order, 'pay_mock_someoneelse01');
    assert.equal(isValidPaymentSignature(order, payment, other), false);
  });

  it('rejects a signature made for a different order', () => {
    assert.equal(isValidPaymentSignature(order, payment, signPayment('order_mock_other0000000', payment)), false);
  });

  it('rejects a tampered signature (one character changed)', () => {
    const sig = signPayment(order, payment);
    const tampered = (sig[0] === 'a' ? 'b' : 'a') + sig.slice(1);
    assert.equal(isValidPaymentSignature(order, payment, tampered), false);
  });

  it('rejects wrong-length and non-string input without throwing', () => {
    assert.equal(isValidPaymentSignature(order, payment, 'abc'), false);
    assert.equal(isValidPaymentSignature(order, payment, ''), false);
    assert.equal(isValidPaymentSignature(order, payment, undefined), false);
    assert.equal(isValidPaymentSignature(order, payment, 12345), false);
  });
});
