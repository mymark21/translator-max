#!/usr/bin/env node
/**
 * Master Campaign Outbound Email Batch & Cloud Scheduler
 * 
 * Manages T0 + T1 (1,088 users) automated scheduling on Resend Cloud.
 * Runs at optimal EDM time: UTC 14:00 (Beijing 22:00 / New York 10:00 AM)
 * 
 * Features:
 * - Status check: node scripts/send-campaign-master.js --status
 * - Dry-run simulation: node scripts/send-campaign-master.js --schedule-all --dry-run
 * - Real cloud execution: node scripts/send-campaign-master.js --schedule-all
 * - Cancel all scheduled: node scripts/send-campaign-master.js --cancel-all-scheduled
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');

// Load environment variables from .env.local
const envPath = path.resolve(__dirname, '../.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  for (const line of envContent.split('\n')) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
      const idx = trimmed.indexOf('=');
      const key = trimmed.substring(0, idx).trim();
      let val = trimmed.substring(idx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.substring(1, val.length - 1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const RESEND_FROM = process.env.RESEND_FROM_EMAIL || 'Translator Max <hello@translatormax.com>';
const RESEND_REPLY_TO = process.env.RESEND_REPLY_TO || 'hello@translatormax.com';
const PROXY_HOST = process.env.LOCAL_PROXY_HOST || '127.0.0.1';
const PROXY_PORT = parseInt(process.env.LOCAL_PROXY_PORT || '7890', 10);

const QUEUE_FILE = path.resolve(__dirname, '../data/campaign_master_queue.json');
const MASTER_CSV = '/Users/terry/Desktop/cc_starter/translator_max_users_master.csv';
const SEED_QUEUE_FILE = path.resolve(__dirname, '../data/seed_campaign_queue.json');

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function loadQueue() {
  if (fs.existsSync(QUEUE_FILE)) {
    return JSON.parse(fs.readFileSync(QUEUE_FILE, 'utf8'));
  }
  return initQueueFromMaster();
}

function saveQueue(data) {
  fs.writeFileSync(QUEUE_FILE, JSON.stringify(data, null, 2), 'utf8');
}

/**
 * Initialize Master Queue from translator_max_users_master.csv and seed_campaign_queue.json
 */
function initQueueFromMaster() {
  console.log('Initializing campaign master queue from master CSV...');
  if (!fs.existsSync(MASTER_CSV)) {
    console.error(`Error: Master CSV not found at ${MASTER_CSV}`);
    process.exit(1);
  }

  // Load existing seed statuses if available
  const existingSeedMap = new Map();
  if (fs.existsSync(SEED_QUEUE_FILE)) {
    try {
      const seedQueue = JSON.parse(fs.readFileSync(SEED_QUEUE_FILE, 'utf8'));
      seedQueue.users.forEach(u => existingSeedMap.set(u.email.toLowerCase(), u));
    } catch (e) {
      console.warn('Warning: Could not parse seed_campaign_queue.json');
    }
  }

  const csvContent = fs.readFileSync(MASTER_CSV, 'utf8').trim().split('\n');
  const users = [];

  for (let i = 1; i < csvContent.length; i++) {
    const line = csvContent[i].replace(/\r/g, '');
    const parts = line.split(',');
    const rank = parseInt(parts[0], 10);
    const tier = parts[1];
    const subsegment = parts[2].replace(/"/g, '');
    const name = parts[3].replace(/"/g, '');
    const email = parts[4].toLowerCase().trim();
    const total_translations = parseInt(parts[5], 10) || 0;
    const active_days = parseInt(parts[6], 10) || 0;
    const translators_used = parseInt(parts[7], 10) || 0;
    const span_days = parseFloat(parts[8]) || 0;
    const first_active = parts[9];
    const last_active = parts[10];
    const is_creator = parts[11] === '1';
    const is_commenter = parts[12] === '1';

    // Only include T0 and T1 in this campaign
    if (tier !== 'T0' && tier !== 'T1') continue;

    let status = 'pending';
    let sent_at = null;
    let scheduled_at = null;
    let resend_id = null;
    let batch_index = null;
    let error = null;

    // Check if user was already sent or scheduled in seed queue
    if (existingSeedMap.has(email)) {
      const existing = existingSeedMap.get(email);
      if (existing.status === 'sent') {
        status = 'sent';
        sent_at = existing.sent_at;
        resend_id = existing.resend_id;
        batch_index = existing.batch_index;
      } else if (existing.status === 'scheduled') {
        // Keep Ranks 6 to 10 if scheduled on Resend (Rank 6-7 fired Sep 25, Rank 8-10 fires Sep 26)
        if (rank <= 10) {
          status = 'scheduled';
          scheduled_at = existing.scheduled_at;
          resend_id = existing.resend_id;
          batch_index = existing.batch_index;
        } else {
          // Rank 11-62 will be re-aligned with the master schedule
          status = 'pending';
        }
      }
    }

    users.push({
      rank,
      tier,
      subsegment,
      name,
      email,
      total_translations,
      active_days,
      translators_used,
      span_days,
      first_active,
      last_active,
      is_creator,
      is_commenter,
      status,
      batch_index,
      scheduled_at,
      sent_at,
      resend_id,
      error
    });
  }

  const queueData = {
    total: users.length,
    users
  };

  saveQueue(queueData);
  console.log(`Initialized master queue with ${users.length} users (T0 + T1).`);
  return queueData;
}

/**
 * Native proxied HTTPS request for Resend API
 */
function makeProxiedCall(pathStr, method, payload) {
  return new Promise((resolve, reject) => {
    const postData = payload ? JSON.stringify(payload) : null;
    const reqHeaders = {
      'Authorization': `Bearer ${RESEND_API_KEY}`,
      'User-Agent': 'TranslatorMax-Campaign/2.0'
    };
    if (postData) {
      reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(postData);
    }

    const proxyReq = http.request({
      host: PROXY_HOST,
      port: PROXY_PORT,
      method: 'CONNECT',
      path: 'api.resend.com:443',
      timeout: 10000
    });

    proxyReq.on('connect', (res, socket) => {
      if (res.statusCode !== 200) {
        return reject(new Error(`Proxy CONNECT failed with status: ${res.statusCode}`));
      }

      const secureReq = https.request({
        hostname: 'api.resend.com',
        path: pathStr,
        method,
        headers: reqHeaders,
        socket,
        agent: false,
        timeout: 15000
      }, apiRes => {
        let body = '';
        apiRes.on('data', chunk => body += chunk);
        apiRes.on('end', () => {
          try {
            const parsed = JSON.parse(body);
            if (apiRes.statusCode >= 200 && apiRes.statusCode < 300) {
              resolve(parsed);
            } else {
              const err = new Error(parsed.message || `Resend error HTTP ${apiRes.statusCode}: ${body}`);
              err.statusCode = apiRes.statusCode;
              reject(err);
            }
          } catch (e) {
            if (apiRes.statusCode >= 200 && apiRes.statusCode < 300) {
              resolve({ ok: true });
            } else {
              const err = new Error(`HTTP ${apiRes.statusCode}: ${body}`);
              err.statusCode = apiRes.statusCode;
              reject(err);
            }
          }
        });
      });

      secureReq.on('error', reject);
      if (postData) secureReq.write(postData);
      secureReq.end();
    });

    proxyReq.on('error', reject);
    proxyReq.end();
  });
}

/**
 * Resilient request with automatic retries for rate limits (429) and network glitches
 */
async function sendProxiedResendRequest(pathStr, method, payload, maxRetries = 3) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await makeProxiedCall(pathStr, method, payload);
    } catch (err) {
      const isRateLimit = err.statusCode === 429 || (err.message && err.message.includes('rate_limit'));
      const isNetwork = err.code === 'ECONNRESET' || err.code === 'ETIMEDOUT' || err.message.includes('CONNECT');
      if ((isRateLimit || isNetwork) && attempt < maxRetries) {
        const backoff = isRateLimit ? 2500 * attempt : 1500 * attempt;
        console.warn(`  ⚠️ [Retry ${attempt}/${maxRetries}] ${err.message} - waiting ${backoff}ms...`);
        await sleep(backoff);
      } else {
        throw err;
      }
    }
  }
}

function cancelViaResend(emailId) {
  return sendProxiedResendRequest(`/emails/${emailId}/cancel`, 'POST', null);
}

function sendViaResend(payload) {
  return sendProxiedResendRequest('/emails', 'POST', payload);
}

/**
 * Builds personalized email for T0 and T1 recipients
 */
function buildEmail(user) {
  const subject = `Quick note from Terry`;
  const claimUrl = 'https://translatormax.com/claim?code=VIP_FOUNDER_GIFT';
  
  // Clean greeting
  let greeting = 'Hi there,';
  if (user.name && user.name.toLowerCase() !== 'there') {
    greeting = `Hi ${user.name} (I don't know if I got it right 😅),`;
  }

  // Dynamic Recognition Paragraph
  let recognitionHtml = '';
  let recognitionText = '';
  let psHtml = '';
  let psText = '';

  if (user.tier === 'T0') {
    recognitionHtml = `<p>You've been with us since the early days of our launch. As we look at the community that truly helped shape Translator Max, you're officially recognized as one of our <b>Top 62 Founding Supporters worldwide</b>.</p>`;
    recognitionText = `You've been with us since the early days of our launch. As we look at the community that truly helped shape Translator Max, you're officially recognized as one of our Top 62 Founding Supporters worldwide.`;
    psHtml = `<i>P.S. As one of our 62 pioneers, your thoughts mean the world to me. If there's ever anything we can do to make Translator Max 10x better for your workflow, just hit reply anytime—it goes straight to my personal inbox.</i>`;
    psText = `P.S. As one of our 62 pioneers, your thoughts mean the world to me. If there's ever anything we can do to make Translator Max 10x better for your workflow, just hit reply anytime—it goes straight to my personal inbox.`;
  } else {
    recognitionHtml = `<p>You've been with us since the early days of our launch. As we look at the community that truly helped shape Translator Max, you're officially recognized as one of our <b>most active early supporters and core contributors</b>.</p>`;
    recognitionText = `You've been with us since the early days of our launch. As we look at the community that truly helped shape Translator Max, you're officially recognized as one of our most active early supporters and core contributors.`;
    psHtml = `<i>P.S. As one of our core supporters, your thoughts mean the world to me. If there's ever anything we can do to make Translator Max 10x better for your workflow, just hit reply anytime—it goes straight to my personal inbox.</i>`;
    psText = `P.S. As one of our core supporters, your thoughts mean the world to me. If there's ever anything we can do to make Translator Max 10x better for your workflow, just hit reply anytime—it goes straight to my personal inbox.`;
  }

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 15px; line-height: 1.6; color: #1e293b; max-width: 580px; margin: 0 auto; padding: 24px 12px; background-color: #ffffff;">
  <p style="margin-top: 0;">${greeting}</p>
  
  <p>I'm Terry, the creator of <a href="https://translatormax.com" style="color: #2563eb; text-decoration: underline;">Translator Max</a>.</p>
  
  ${recognitionHtml}
  
  <p>Building an independent product is always a leap of faith, and having supporters like you rely on Translator Max is the main reason this project is thriving today.</p>
  
  <p>To say a proper thank you, I want to give you <b>30 Days of TranslatorMax Pro ($3.99 Value)</b>—completely on us.</p>
  
  <!-- VIP Privileges Card -->
  <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 18px 20px; margin: 24px 0;">
    <div style="font-weight: 700; color: #0f172a; margin-bottom: 10px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px;">
      🎁 Your VIP Founding Privileges:
    </div>
    <ul style="margin: 0; padding-left: 20px; color: #334155; font-size: 14px; line-height: 1.7;">
      <li style="margin-bottom: 6px;"><b>100% Ad-Free Experience</b> across the entire platform</li>
      <li style="margin-bottom: 6px;"><b>Creator Privilege</b> for publishing custom translators</li>
      <li style="margin-bottom: 0;"><b>Priority AI Translation Speed</b> during peak hours</li>
    </ul>
  </div>
  
  <p style="margin-bottom: 14px; font-size: 14px; color: #64748b;">
    ✓ No credit card required &nbsp;•&nbsp; ✓ Zero automatic charges &nbsp;•&nbsp; ✓ Cancel-free full access
  </p>
  
  <!-- Bulletproof Mobile-Friendly CTA Button -->
  <table border="0" cellpadding="0" cellspacing="0" style="margin: 24px 0 32px 0;">
    <tr>
      <td align="center" bgcolor="#2563eb" style="border-radius: 8px;">
        <a href="${claimUrl}" target="_blank" style="font-size: 15px; font-weight: 600; color: #ffffff !important; text-decoration: none; padding: 14px 28px; display: inline-block; border-radius: 8px; background-color: #2563eb;">
          Claim Your 30-Day Pro Gift &rarr;
        </a>
      </td>
    </tr>
  </table>
  
  <p style="color: #64748b; font-size: 14px; margin-top: 24px; line-height: 1.6;">
    ${psHtml}
  </p>
  
  <p style="margin-top: 32px; border-top: 1px solid #f1f5f9; padding-top: 20px;">
    Warmly,<br>
    <b>Terry</b><br>
    <span style="color: #64748b; font-size: 13px;">Creator, Translator Max</span>
  </p>
  
  <div style="margin-top: 40px; padding-top: 15px; border-top: 1px solid #f1f5f9; font-size: 12px; color: #94a3b8;">
    You're receiving this note because you're an early user of Translator Max. If you prefer not to receive personal notes from me, simply reply "unsubscribe".
  </div>
</body>
</html>
  `.trim();

  const text = `
${greeting}

I'm Terry, the creator of Translator Max (https://translatormax.com).

${recognitionText}

Building an independent product is always a leap of faith, and having supporters like you rely on Translator Max is the main reason this project is thriving today.

To say a proper thank you, I want to give you 30 Days of TranslatorMax Pro ($3.99 Value)—completely on us.

Your VIP Founding Privileges:
- 100% Ad-Free Experience across the entire platform
- Creator Privilege for publishing custom translators
- Priority AI Translation Speed during peak hours

(No credit card required • Zero automatic charges • Cancel-free full access)

Claim your gift here:
👉 ${claimUrl}

Warmly,
Terry
Creator, Translator Max

---
${psText}

You're receiving this note because you're an early user of Translator Max. If you prefer not to receive personal notes from me, simply reply "unsubscribe".
  `.trim();

  return { subject, html, text };
}

/**
 * The Master 20-Day Warmup Schedule (Starting Tomorrow, Sep 27)
 */
const MASTER_DAILY_SCHEDULE = [
  // Sep 27 - Sep 30: Finish T0 (52 remaining users)
  { date: '2026-09-27', quota: 5,  label: 'T0 Final (Rank 11-15)' },
  { date: '2026-09-28', quota: 8,  label: 'T0 Final (Rank 16-23)' },
  { date: '2026-09-29', quota: 14, label: 'T0 Final (Rank 24-37)' },
  { date: '2026-09-30', quota: 25, label: 'T0 Final (Rank 38-62) [T0 COMPLETE]' },

  // Oct 01 - Oct 16: T1 Users (1,026 users)
  { date: '2026-10-01', quota: 30, label: 'T1 Kickoff: Creators (Rank 63-92)' },
  { date: '2026-10-02', quota: 40, label: 'T1 Creators + Churned Super Users (Rank 93-132)' },
  { date: '2026-10-03', quota: 50, label: 'T1 Churned Super Users + Commenters (Rank 133-182)' },
  { date: '2026-10-04', quota: 60, label: 'T1 Commenters + Habitual (Rank 183-242)' },
  { date: '2026-10-05', quota: 65, label: 'T1 Habitual Users (Rank 243-307)' },
  { date: '2026-10-06', quota: 70, label: 'T1 Habitual Users (Rank 308-377)' },
  { date: '2026-10-07', quota: 75, label: 'T1 Habitual + Returners (Rank 378-452)' },
  { date: '2026-10-08', quota: 75, label: 'T1 Long-span Returners (Rank 453-527)' },
  { date: '2026-10-09', quota: 75, label: 'T1 2-Day Retention Users (Rank 528-602)' },
  { date: '2026-10-10', quota: 75, label: 'T1 2-Day Retention Users (Rank 603-677)' },
  { date: '2026-10-11', quota: 75, label: 'T1 2-Day Retention + Task Power (Rank 678-752)' },
  { date: '2026-10-12', quota: 75, label: 'T1 Single-day Task Power (Rank 753-827)' },
  { date: '2026-10-13', quota: 75, label: 'T1 Single-day Task Power (Rank 828-902)' },
  { date: '2026-10-14', quota: 75, label: 'T1 Single-day Task Power (Rank 903-977)' },
  { date: '2026-10-15', quota: 75, label: 'T1 Single-day Task Power (Rank 978-1052)' },
  { date: '2026-10-16', quota: 36, label: 'T1 Single-day Task Power (Rank 1053-1088) [T1 COMPLETE]' }
];

async function main() {
  const args = process.argv.slice(2);
  const isStatus = args.includes('--status');
  const isDryRun = args.includes('--dry-run');
  const isScheduleAll = args.includes('--schedule-all');
  const isCancelScheduled = args.includes('--cancel-all-scheduled');
  const isInit = args.includes('--init');

  if (isInit) {
    initQueueFromMaster();
    return;
  }

  const queueData = loadQueue();
  const users = queueData.users;

  // Status check
  if (isStatus) {
    const total = users.length;
    const sent = users.filter(u => u.status === 'sent').length;
    const scheduled = users.filter(u => u.status === 'scheduled').length;
    const pending = users.filter(u => u.status === 'pending').length;
    const failed = users.filter(u => u.status === 'failed').length;

    console.log('\n======================================================');
    console.log('       TRANSLATOR MAX CAMPAIGN MASTER QUEUE STATUS    ');
    console.log('======================================================');
    console.log(`Total Target Audience (T0 + T1):  ${total}`);
    console.log(`Delivered / Sent:                 ${sent} (${((sent / total) * 100).toFixed(1)}%)`);
    console.log(`Scheduled on Resend Cloud:        ${scheduled} (${((scheduled / total) * 100).toFixed(1)}%)`);
    console.log(`Pending Scheduling:               ${pending}`);
    console.log(`Failed:                           ${failed}`);

    if (scheduled > 0) {
      console.log('\n--- Upcoming Scheduled Batches on Resend Cloud ---');
      const byDate = {};
      users.filter(u => u.status === 'scheduled').forEach(u => {
        const d = u.scheduled_at.split('T')[0];
        byDate[d] = (byDate[d] || 0) + 1;
      });
      for (const [date, count] of Object.entries(byDate).sort()) {
        console.log(`  📅 ${date} at 14:00 UTC (Beijing 22:00): ${count.toString().padStart(2, ' ')} emails`);
      }
    }
    console.log('======================================================\n');
    return;
  }

  // Cancel all scheduled
  if (isCancelScheduled) {
    const scheduledUsers = users.filter(u => u.status === 'scheduled');
    if (scheduledUsers.length === 0) {
      console.log('No scheduled emails found to cancel.');
      return;
    }
    console.log(`Cancelling ${scheduledUsers.length} scheduled emails on Resend Cloud...`);
    for (const u of scheduledUsers) {
      if (u.resend_id) {
        try {
          await cancelViaResend(u.resend_id);
          console.log(`  Cancelled #${u.rank} <${u.email}> (${u.resend_id})`);
        } catch (err) {
          console.error(`  Failed to cancel #${u.rank}: ${err.message}`);
        }
      }
      u.status = 'pending';
      u.scheduled_at = null;
      u.resend_id = null;
      u.batch_index = null;
    }
    saveQueue(queueData);
    console.log('All scheduled emails cancelled and reverted to pending.');
    return;
  }

  // Schedule all pending users
  if (isScheduleAll) {
    const pendingUsers = users.filter(u => u.status === 'pending');
    if (pendingUsers.length === 0) {
      console.log('No pending users to schedule! All users are either sent or already scheduled.');
      return;
    }

    console.log('\n======================================================');
    console.log(`  SCHEDULING ${pendingUsers.length} PENDING USERS (T0 + T1) ON RESEND CLOUD`);
    console.log('======================================================');
    console.log(`Total Days: ${MASTER_DAILY_SCHEDULE.length} days (Sep 27 ~ Oct 16)`);
    console.log(`Delivery Time: 14:00 UTC (Beijing 22:00 CST / New York 10:00 AM EDT)`);
    console.log(`Proxy: http://${PROXY_HOST}:${PROXY_PORT}`);
    console.log(`Mode: ${isDryRun ? '🔍 DRY-RUN (Simulation only, zero real sends)' : '🚀 PRODUCTION RUN'}\n`);

    let pendingIdx = 0;
    let scheduledTotal = 0;

    for (let dayIdx = 0; dayIdx < MASTER_DAILY_SCHEDULE.length; dayIdx++) {
      const { date, quota, label } = MASTER_DAILY_SCHEDULE[dayIdx];
      const scheduledIso = `${date}T14:00:00.000Z`;
      const batchNum = dayIdx + 4; // Day 1-3 were Sep 24, 25, 26

      const alreadyScheduledForDay = users.filter(u => u.status === 'scheduled' && u.scheduled_at && u.scheduled_at.startsWith(date)).length;
      const neededForDay = Math.max(0, quota - alreadyScheduledForDay);

      console.log(`\n📅 Day ${dayIdx + 4} [${date} 22:00 Beijing] -> Quota: ${quota} emails (already scheduled: ${alreadyScheduledForDay}, needed: ${neededForDay}) | ${label}`);

      if (neededForDay === 0) {
        continue;
      }

      for (let k = 0; k < neededForDay; k++) {
        if (pendingIdx >= pendingUsers.length) break;
        const user = pendingUsers[pendingIdx++];
        const { subject, html, text } = buildEmail(user);
        const payload = {
          from: RESEND_FROM,
          to: [user.email],
          reply_to: RESEND_REPLY_TO,
          subject,
          html,
          text,
          scheduled_at: scheduledIso
        };

        if (isDryRun) {
          console.log(`  [DRY-RUN] [${alreadyScheduledForDay + k + 1}/${quota}] #${user.rank} [${user.tier}] ${user.name} <${user.email}>`);
        } else {
          try {
            const res = await sendViaResend(payload);
            user.status = 'scheduled';
            user.scheduled_at = scheduledIso;
            user.resend_id = res.id;
            user.batch_index = batchNum;
            user.error = null;
            scheduledTotal++;
            console.log(`  ✅ Scheduled [${alreadyScheduledForDay + k + 1}/${quota}] (Total: ${scheduledTotal}/${pendingUsers.length}): #${user.rank} [${user.tier}] ${user.name} <${user.email}> (ID: ${res.id})`);
          } catch (err) {
            user.error = err.message;
            console.error(`  ❌ Failed #${user.rank} <${user.email}>: ${err.message}`);
          }
          // Persist progress immediately
          saveQueue(queueData);
          // Friendly delay between API calls (550ms honors Resend's 2 req/s limit)
          await sleep(550);
        }
      }
    }

    if (isDryRun) {
      console.log(`\n[DRY-RUN COMPLETE] Successfully simulated scheduling for ${pendingUsers.length} users across ${MASTER_DAILY_SCHEDULE.length} days!`);
      console.log(`To execute for real on Resend Cloud, run:`);
      console.log(`node translator-max/scripts/send-campaign-master.js --schedule-all\n`);
    } else {
      console.log(`\n🎉 [ALL COMPLETE] Successfully scheduled ${scheduledTotal} users on Resend Cloud!`);
      console.log(`Resend Cloud will automatically deliver each batch daily at 14:00 UTC (Beijing 22:00).`);
      console.log(`You can now safely shut down your machine—zero background scripts required.`);
    }
  }
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
