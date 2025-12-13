import { NextRequest, NextResponse } from 'next/server';
import { getPromptTemplateTemp } from '../../../../../lib/translatorTempSource';
import { serverRateLimit } from '../../../../../lib/serverRateLimit';

/**
 * Translator Prompt API - 获取translator的完整promptTemplate
 * 
 * 此API提供完整的promptTemplate，但有严格的限流和验证
 * 主要用于实际翻译过程中获取模板
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  
  // 应用严格的限流
  const { limited, retryAfter } = serverRateLimit(req);
  if (limited) {
    return new NextResponse('Too Many Requests', {
      status: 429,
      headers: {
        'Retry-After': String(retryAfter || 60),
        'Content-Type': 'text/plain',
      },
    });
  }
  
  try {
    
    // 验证请求来源 - 检查Referer头
    const referer = req.headers.get('referer') || '';
    const host = req.headers.get('host') || '';
    
    // 如果referer不是来自同一域名，拒绝请求
    if (!referer.includes(host)) {
      return NextResponse.json(
        { error: 'Unauthorized access' },
        { status: 403 }
      );
    }
    
    // 获取promptTemplate（来自 temp 数据源）
    const promptTemplate = await getPromptTemplateTemp(id);
    
    if (!promptTemplate) {
      return NextResponse.json(
        { error: 'Prompt template not found' },
        { status: 404 }
      );
    }
    
    // 返回完整的promptTemplate，但不允许缓存
    return new NextResponse(JSON.stringify({ promptTemplate }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, max-age=0, must-revalidate',
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch prompt template' },
      { status: 500 }
    );
  }
} 
