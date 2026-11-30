import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRegistrationCertificate } from './rcOcr.ts';

/**
 * RC cards print three date-like values that OCR easily crosses over:
 * registration (DD/MM/YYYY), registration validity / expiry (DD/MM/YYYY) and
 * month-year of manufacture (MM/YYYY). These tests keep each value in its own
 * field, including when OCR spacing makes the expiry look like a month-year.
 */

test('Expiry month-year is not reported as the manufacturing month-year', () => {
  const text = [
    'Date of Regn 12/05/2018',
    'Regn Valid Up to 11 /05/2033', // OCR inserts a space around the separator
    'Month-Year of Manufacture 05/2018',
  ].join('\n');
  const rc = parseRegistrationCertificate(text);
  assert.equal(rc.manufactureMonthYear, '05-2018');
  assert.equal(rc.registrationValidUpto, '2033-05-11');
  assert.equal(rc.registrationDate, '2018-05-12');
});

test('Expiry-only card does not invent a manufacturing month-year or registration date', () => {
  const rc = parseRegistrationCertificate('Regn Valid Up to 11 /05/2033');
  assert.equal(rc.registrationValidUpto, '2033-05-11');
  assert.equal(rc.manufactureMonthYear, undefined);
  assert.equal(rc.registrationDate, undefined);
});

test('Manufacturing month-year is not reported as the registration expiry', () => {
  const text = [
    'Date of Regn 12-05-2018',
    'Month-Year of Manufacture 07-2016', // older than registration
    'Regn Valid Up to 11-05-2033',
  ].join('\n');
  const rc = parseRegistrationCertificate(text);
  assert.equal(rc.manufactureMonthYear, '07-2016');
  assert.equal(rc.registrationValidUpto, '2033-05-11');
  assert.notEqual(rc.registrationValidUpto, rc.manufactureMonthYear);
});

test('Card issue date equal to registration date does not push expiry into registration', () => {
  const text = [
    'Regn. No. GJ38S1889',
    'Date of Regn: 12-05-2018',
    'Regn Valid Up to: 11-05-2033',
    'Month-Year of Manufacture: 05-2018',
    'Card Issue Date (12-05-2018)',
  ].join('\n');
  const rc = parseRegistrationCertificate(text);
  assert.equal(rc.cardIssueDate, '2018-05-12');
  assert.equal(rc.registrationDate, '2018-05-12');
  assert.equal(rc.registrationValidUpto, '2033-05-11');
  assert.equal(rc.manufactureMonthYear, '05-2018');
});

test('Unlabelled dates still fall back to registration then expiry', () => {
  const text = ['12-05-2018', '11-05-2033'].join('\n');
  const rc = parseRegistrationCertificate(text);
  assert.equal(rc.registrationDate, '2018-05-12');
  assert.equal(rc.registrationValidUpto, '2033-05-11');
});
