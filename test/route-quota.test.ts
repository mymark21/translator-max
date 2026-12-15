import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { NextRequest } from 'next/server';

(process.env as any).NODE_ENV = 'test';
process.env.INTERNAL_API_SECRET = 'test_internal_secret';
process.env.DEEPSEEK_API_KEY = 'test_deepseek_key';

interface MockEvent {
  userKey: string;
  kind: string;
  fileHash?: string;
  pageIndex?: number;
  pages?: number;
  chars?: number;
}

let mockEvents: MockEvent[] = [];
let server: http.Server;

before(async () => {
  await new Promise<void>((resolve) => {
    server = http.createServer(async (req, res) => {
      const url = req.url || '';

      let bodyText = '';
      for await (const chunk of req) {
        bodyText += chunk;
      }

      // 1. Worker usage consume mock
      if (url.startsWith('/api/usage/consume')) {
        const body = bodyText ? JSON.parse(bodyText) : {};
        const { userKey, tier, fileHash, pageIndex, kind, files, pages, chars } = body;

        // PDF mode
        if (pages !== undefined && pages > 0) {
          const limit = tier === 'pro' ? 50 : 10;
          if (fileHash && typeof pageIndex === 'number') {
            const existing = mockEvents.find(
              (e) => e.userKey === userKey && e.kind === 'pdf' && e.fileHash === fileHash && e.pageIndex === pageIndex
            );
            if (existing) {
              const used = mockEvents
                .filter((e) => e.userKey === userKey && e.kind === 'pdf')
                .reduce((acc, e) => acc + (e.pages || 0), 0);
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(
                JSON.stringify({
                  allowed: true,
                  idempotent: true,
                  deducted: false,
                  code: 'page_budget',
                  limit,
                  used,
                  remaining: Math.max(0, limit - used),
                  pdfPagesUsed: used,
                  pdfPagesLimit: limit,
                })
              );
              return;
            }
          }

          const currentUsed = mockEvents
            .filter((e) => e.userKey === userKey && e.kind === 'pdf')
            .reduce((acc, e) => acc + (e.pages || 0), 0);

          if (currentUsed + pages > limit) {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(
              JSON.stringify({
                allowed: false,
                code: 'page_budget',
                reason: 'PDF_PAGE_LIMIT',
                limit,
                used: currentUsed,
                remaining: Math.max(0, limit - currentUsed),
                pdfPagesUsed: currentUsed,
                pdfPagesLimit: limit,
              })
            );
            return;
          }

          mockEvents.push({ userKey, kind: 'pdf', fileHash, pageIndex, pages });
          const newUsed = currentUsed + pages;
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              allowed: true,
              deducted: true,
              code: 'page_budget',
              limit,
              used: newUsed,
              remaining: Math.max(0, limit - newUsed),
              pdfPagesUsed: newUsed,
              pdfPagesLimit: limit,
            })
          );
          return;
        }

        // Text file mode
        if (files !== undefined || kind === 'text_file') {
          const limit = 10;
          if (fileHash) {
            const existing = mockEvents.find(
              (e) => e.userKey === userKey && (e.kind === 'text_file' || e.kind === 'file') && e.fileHash === fileHash
            );
            if (existing) {
              const used = mockEvents.filter(
                (e) => e.userKey === userKey && (e.kind === 'text_file' || e.kind === 'file')
              ).length;
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(
                JSON.stringify({
                  allowed: true,
                  idempotent: true,
                  deducted: false,
                  code: 'file_budget',
                  limit,
                  used,
                  remaining: Math.max(0, limit - used),
                  textFilesUsed: used,
                  textFilesLimit: limit,
                })
              );
              return;
            }
          }

          const currentFiles = mockEvents.filter(
            (e) => e.userKey === userKey && (e.kind === 'text_file' || e.kind === 'file')
          ).length;

          if (currentFiles + (files || 1) > limit) {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(
              JSON.stringify({
                allowed: false,
                code: 'file_budget',
                reason: 'FILE_DAILY_LIMIT',
                limit,
                used: currentFiles,
                remaining: 0,
                textFilesUsed: currentFiles,
                textFilesLimit: limit,
              })
            );
            return;
          }

          mockEvents.push({ userKey, kind: 'text_file', fileHash, chars });
          const newUsed = currentFiles + (files || 1);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              allowed: true,
              code: 'file_budget',
              limit,
              used: newUsed,
              remaining: Math.max(0, limit - newUsed),
              textFilesUsed: newUsed,
              textFilesLimit: limit,
            })
          );
          return;
        }

        // General fallback
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ allowed: true, remaining: 10000, used: chars || 0, limit: 50000 }));
        return;
      }

      // 2. OpenAI / DeepSeek completions mock
      if (url.includes('/chat/completions')) {
        const isStream = bodyText.includes('"stream":true');
        if (isStream) {
          res.writeHead(200, {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache',
          });
          res.write('data: {"choices":[{"delta":{"content":"Translated text"}}]}\\n\\n');
          res.write('data: [DONE]\\n\\n');
          res.end();
          return;
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: '# Translated Markdown Page\\n\\nContent here.',
                },
                finish_reason: 'stop',
              },
            ],
          })
        );
        return;
      }

      res.writeHead(404);
      res.end('Not found');
    });

    server.listen(0, '127.0.0.1', () => {
      const port = (server.address() as any).port;
      process.env.CLOUDFLARE_WORKER_API_BASE = `http://127.0.0.1:${port}`;
      process.env.AI_API_BASE_URL = `http://127.0.0.1:${port}/v1`;
      resolve();
    });
  });
});

after(() => {
  server?.close();
});

// Import route handlers
import { POST as visionPost } from '../app/api/translate/vision/route';
import { POST as translatePost } from '../app/api/translate/route';

test('1. PDF Vision 路由: 相同 fileHash + batchStart 连续两次 -> 第二次 deducted === false / idempotent === true，可用页数不变', async () => {
  mockEvents = [];
  const fileHash = 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90';
  const batchStart = 1;

  // 1st request
  const req1 = new NextRequest('http://localhost:3000/api/translate/vision', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      images: ['data:image/jpeg;base64,' + Buffer.from('fake-image-1').toString('base64')],
      targetLang: 'Spanish',
      idToken: 'test-token:verified:user-pdf-1',
      fileHash,
      batchStart,
    }),
  });

  const res1 = await visionPost(req1);
  assert.equal(res1.status, 200);
  const data1 = await res1.json();
  assert.equal(data1.pages, 1);
  assert.equal(data1.deducted, true);
  assert.equal(res1.headers.get('x-tm-deducted'), '1');
  assert.equal(res1.headers.get('x-tm-pdf-pages-used'), '1');

  // 2nd request (retry exact same fileHash and batchStart)
  const req2 = new NextRequest('http://localhost:3000/api/translate/vision', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      images: ['data:image/jpeg;base64,' + Buffer.from('fake-image-1').toString('base64')],
      targetLang: 'Spanish',
      idToken: 'test-token:verified:user-pdf-1',
      fileHash,
      batchStart,
    }),
  });

  const res2 = await visionPost(req2);
  assert.equal(res2.status, 200);
  const data2 = await res2.json();
  assert.equal(data2.pages, 1);
  assert.equal(data2.deducted, false);
  assert.equal(data2.idempotent, true);
  assert.equal(res2.headers.get('x-tm-deducted'), '0');
  assert.equal(res2.headers.get('x-tm-idempotent'), '1');
  // 可用页数不变 (used remains 1)
  assert.equal(res2.headers.get('x-tm-pdf-pages-used'), '1');
});

test('2. PDF Vision 路由: 不同 batchStart -> 正常扣减', async () => {
  const fileHash = 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90';
  const batchStart = 4; // next batch (e.g. pages 4..5)

  const req = new NextRequest('http://localhost:3000/api/translate/vision', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      images: [
        'data:image/jpeg;base64,' + Buffer.from('fake-image-4').toString('base64'),
        'data:image/jpeg;base64,' + Buffer.from('fake-image-5').toString('base64'),
      ],
      targetLang: 'Spanish',
      idToken: 'test-token:verified:user-pdf-1',
      fileHash,
      batchStart,
    }),
  });

  const res = await visionPost(req);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.pages, 2);
  assert.equal(data.deducted, true);
  assert.equal(res.headers.get('x-tm-deducted'), '1');
  assert.equal(res.headers.get('x-tm-pdf-pages-used'), '3'); // 1 page from earlier + 2 new pages = 3
});

test('3. 文本翻译路由: 相同 fileHash 提交两次 -> 只计 1 个文件', async () => {
  mockEvents = [];
  const fileHash = 'f111111111111111111111111111111111111111111111111111111111111111';

  // 1st submission
  const req1 = new NextRequest('http://localhost:3000/api/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: 'First submission text',
      translatorId: 'ai-txt-translator',
      idToken: 'test-token:verified:user-txt-1',
      kind: 'text_file',
      files: 1,
      fileHash,
    }),
  });

  const res1 = await translatePost(req1);
  assert.equal(res1.status, 200);
  assert.equal(res1.headers.get('x-tm-text-files-used'), '1');
  assert.equal(res1.headers.get('x-tm-deducted'), '1');
  await res1.text(); // drain stream

  // 2nd submission (same fileHash)
  const req2 = new NextRequest('http://localhost:3000/api/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: 'First submission text retry',
      translatorId: 'ai-txt-translator',
      idToken: 'test-token:verified:user-txt-1',
      kind: 'text_file',
      files: 1,
      fileHash,
    }),
  });

  const res2 = await translatePost(req2);
  assert.equal(res2.status, 200);
  assert.equal(res2.headers.get('x-tm-text-files-used'), '1'); // unchanged, still 1 file
  assert.equal(res2.headers.get('x-tm-idempotent'), '1');
  assert.equal(res2.headers.get('x-tm-deducted'), '0');
  await res2.text(); // drain stream

  // Total recorded text files in database is still 1
  const textEvents = mockEvents.filter((e) => e.kind === 'text_file');
  assert.equal(textEvents.length, 1);
});

test('4. 文本翻译路由: 第 11 个不同文件 -> 拦截并返回 file_budget', async () => {
  // Submit files 2 through 10 (distinct fileHashes)
  for (let i = 2; i <= 10; i++) {
    const fileHash = `f${String(i).padStart(63, '0')}`;
    const req = new NextRequest('http://localhost:3000/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: `Text file content ${i}`,
        translatorId: 'ai-txt-translator',
        idToken: 'test-token:verified:user-txt-1',
        kind: 'text_file',
        files: 1,
        fileHash,
      }),
    });
    const res = await translatePost(req);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-tm-text-files-used'), String(i));
    await res.text(); // drain stream
  }

  // 11th distinct file
  const fileHash11 = 'f000000000000000000000000000000000000000000000000000000000000011';
  const req11 = new NextRequest('http://localhost:3000/api/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: 'Text file content 11',
      translatorId: 'ai-txt-translator',
      idToken: 'test-token:verified:user-txt-1',
      kind: 'text_file',
      files: 1,
      fileHash: fileHash11,
    }),
  });

  const res11 = await translatePost(req11);
  assert.equal(res11.status, 429);
  const data11 = await res11.json();
  assert.equal(data11.code, 'file_budget');
  assert.equal(data11.used, 10);
  assert.equal(data11.limit, 10);
  assert.equal(data11.remaining, 0);
});
