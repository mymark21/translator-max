#!/usr/bin/env node

/**
 * CLI Tool for directly inspecting and moderating comments in Cloudflare D1 database.
 * No web UI exposure. Runs purely on local machine.
 *
 * Usage:
 *   node scripts/comments-db.js stats
 *   node scripts/comments-db.js list [pending|approved|rejected|all]
 *   node scripts/comments-db.js approve <id...>
 *   node scripts/comments-db.js reject <id...>
 *   node scripts/comments-db.js approve-all
 */

const API_BASE = 'https://translator-api.tangchijin.workers.dev';

async function fetchAllComments() {
  const res = await fetch(`${API_BASE}/api/admin/comments`, { cache: 'no-store' });
  const data = await res.json();
  if (!data.success) {
    throw new Error(data.error || 'Failed to fetch comments');
  }
  return data.data;
}

async function updateStatus(id, status) {
  const res = await fetch(`${API_BASE}/api/admin/comments/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, status }),
  });
  const data = await res.json();
  if (!data.success) {
    throw new Error(data.error || `Failed to update comment #${id}`);
  }
  return data;
}

function maskUsername(email) {
  if (!email) return 'anonymous';
  const name = email.split('@')[0];
  if (name.length <= 3) {
    const mid = Math.floor(name.length / 2);
    return name.slice(0, mid) + '***' + name.slice(mid);
  }
  const start = Math.round((name.length - 3) / 2);
  return name.slice(0, start) + '***' + name.slice(start + 3);
}

function isApproved(status) {
  return status === '1' || status === 'approved';
}

function isRejected(status) {
  return status === 'rejected' || status === '-1';
}

function isPending(status) {
  return !isApproved(status) && !isRejected(status);
}

async function main() {
  const [,, command, ...args] = process.argv;

  if (!command || command === 'help' || command === '--help') {
    console.log(`
Translator Max - Database Comments CLI Tool
===========================================
Commands:
  node scripts/comments-db.js stats                    Show statistics (total, pending, approved, rejected)
  node scripts/comments-db.js list [filter]            List comments (filters: pending, approved, rejected, all; default: pending)
  node scripts/comments-db.js approve <id1> [id2...]   Approve comment(s) to be publicly visible
  node scripts/comments-db.js reject <id1> [id2...]    Reject/hide comment(s)
  node scripts/comments-db.js approve-all              Approve all pending comments
`);
    return;
  }

  try {
    if (command === 'stats') {
      const comments = await fetchAllComments();
      const pending = comments.filter(c => isPending(c.status));
      const approved = comments.filter(c => isApproved(c.status));
      const rejected = comments.filter(c => isRejected(c.status));

      console.log('--- Comments Database Statistics ---');
      console.log(`Total:     ${comments.length}`);
      console.log(`Pending:   ${pending.length} (hidden from public)`);
      console.log(`Approved:  ${approved.length} (visible to public)`);
      console.log(`Rejected:  ${rejected.length} (hidden from public)`);
      return;
    }

    if (command === 'list') {
      const filter = args[0] || 'pending';
      const comments = await fetchAllComments();
      const filtered = comments.filter(c => {
        if (filter === 'pending') return isPending(c.status);
        if (filter === 'approved') return isApproved(c.status);
        if (filter === 'rejected') return isRejected(c.status);
        return true;
      });

      console.log(`Found ${filtered.length} comment(s) [Filter: ${filter}]:\n`);
      filtered.forEach(c => {
        const statusLabel = isApproved(c.status)
          ? '\x1b[32m[APPROVED]\x1b[0m'
          : isRejected(c.status)
          ? '\x1b[31m[REJECTED]\x1b[0m'
          : '\x1b[33m[PENDING]\x1b[0m';
        console.log(`${statusLabel} #${c.id} | ${c.created_at} | User: ${maskUsername(c.email)} (${c.email})`);
        console.log(`  URL:     ${c.from_url || 'N/A'}`);
        console.log(`  Content: "${c.content.replace(/\n/g, ' ')}"`);
        console.log('');
      });
      return;
    }

    if (command === 'approve') {
      if (args.length === 0) {
        console.error('Error: Please provide at least one comment ID to approve.');
        process.exit(1);
      }
      for (const idStr of args) {
        const id = parseInt(idStr, 10);
        if (isNaN(id)) continue;
        await updateStatus(id, '1');
        console.log(`\x1b[32m✓ Comment #${id} is now APPROVED and visible to the public.\x1b[0m`);
      }
      return;
    }

    if (command === 'reject') {
      if (args.length === 0) {
        console.error('Error: Please provide at least one comment ID to reject.');
        process.exit(1);
      }
      for (const idStr of args) {
        const id = parseInt(idStr, 10);
        if (isNaN(id)) continue;
        await updateStatus(id, 'rejected');
        console.log(`\x1b[31m✓ Comment #${id} is now REJECTED and hidden.\x1b[0m`);
      }
      return;
    }

    if (command === 'approve-all') {
      const comments = await fetchAllComments();
      const pending = comments.filter(c => isPending(c.status));
      if (pending.length === 0) {
        console.log('No pending comments to approve.');
        return;
      }
      console.log(`Approving ${pending.length} pending comments...`);
      for (const c of pending) {
        await updateStatus(c.id, '1');
        console.log(`  ✓ Approved #${c.id} (${maskUsername(c.email)})`);
      }
      console.log(`\n\x1b[32mSuccessfully approved all ${pending.length} pending comments!\x1b[0m`);
      return;
    }

    console.error(`Unknown command: "${command}". Run "node scripts/comments-db.js help" for usage.`);
  } catch (err) {
    console.error('Execution error:', err.message);
    process.exit(1);
  }
}

main();
