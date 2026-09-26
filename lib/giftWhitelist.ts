/**
 * Email whitelist for the Claim Pro Gift program.
 *
 * Contains the 62 core early community members who are eligible to claim the
 * founder Pro gift. Emails are stored lowercased for case-insensitive matching.
 */

export const CORE_USER_EMAILS: string[] = [
  'chigosimuzo.anyanwu@cttech.org',
  'chuckabenson57@gmail.com',
  'limsoonyi869@gmail.com',
  'eliinopea@gmail.com',
  'nadinadanitarocha@gmail.com',
  'alessandruccio2020@gmail.com',
  'murphyjessica1989@gmail.com',
  'yoy78065@gmail.com',
  'tekdev69@gmail.com',
  'dalhousealiyah@gmail.com',
  'emmangloria0@gmail.com',
  'monaghane267@gmail.com',
  'henrryjackson6@gmail.com',
  'medinetsehic2004@gmail.com',
  'abarybereansbrentxyleyahuahyah@gmail.com',
  'lucyano4life@gmail.com',
  'haileyworships@gmail.com',
  'emreegegurbuz@hotmail.com',
  'ihsankemalcam@gmail.com',
  'banasgrzesiek7@gmail.com',
  'raphaelmeeus67@gmail.com',
  'cpage367@gmail.com',
  'herdamonsa99@gmail.com',
  'nix002003@gmail.com',
  'brentxylebrentxyle.official@gmail.com',
  'zockim11@gmail.com',
  'asudharshun@gmail.com',
  'dominik.hronik17@gmail.com',
  'acockyone@gmail.com',
  'ramses.garcia.1432@gmail.com',
  'bonsyharper@gmail.com',
  'happyhaliey725@gmail.com',
  'kexje8618@gmail.com',
  'lovelysnakecharmer@gmail.com',
  'verafettehova@gmail.com',
  'alkdh8656@gmail.com',
  'david.j.garton@googlemail.com',
  'ahappycake@gmail.com',
  'sumanvisamaster@gmail.com',
  'komalvisamaster@gmail.com',
  'estomates@gmail.com',
  'damilolaashiru1612@gmail.com',
  'mehul.patel0685@gmail.com',
  'rekhavisamaster022@gmail.com',
  'mariomarko252@gmail.com',
  'tjuatjafiona@gmail.com',
  'bellemorrison1006@gmail.com',
  'shashibi1122@gmail.com',
  'sbrenotcorbett@gmail.com',
  'yorkterrior10@gmail.com',
  'dyoosh88@gmail.com',
  'yummy78065666@gmail.com',
  'jaylee.riddle@gmail.com',
  'jerichoricho863@gmail.com',
  'ahrynsmith5554@gmail.com',
  'diptarkobandyo@gmail.com',
  'nyannekomurzik@gmail.com',
  'mythshunter33@gmail.com',
  'nataliadrac973@gmail.com',
  'dalenchan9@gmail.com',
  'nadivadwijelita@gmail.com',
  'mathhandymanllc@gmail.com',
];

import { TIER1_USER_EMAILS } from './tier1Whitelist';

function normalizeEmail(email?: string | null): string {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function getEnvWhitelist(): string[] {
  const raw = process.env.GIFT_WHITELIST_EMAILS;
  if (!raw) return [];
  return raw
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

export function getWhitelistedEmails(): string[] {
  const merged = new Set<string>(CORE_USER_EMAILS.map((e) => e.toLowerCase()));
  for (const email of TIER1_USER_EMAILS) {
    merged.add(email.toLowerCase());
  }
  for (const email of getEnvWhitelist()) {
    merged.add(email);
  }
  return Array.from(merged);
}

export function isEmailWhitelisted(email?: string | null): boolean {
  const normalized = normalizeEmail(email);
  if (!normalized) return false;
  return getWhitelistedEmails().includes(normalized);
}

export default {
  CORE_USER_EMAILS,
  TIER1_USER_EMAILS,
  isEmailWhitelisted,
  getWhitelistedEmails,
};
