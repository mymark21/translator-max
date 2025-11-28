import { NextRequest, NextResponse } from 'next/server';
import { listTranslatorsTemp } from '../../../lib/translatorTempSource';

/**
 * Translators API - 分页获取translator数据
 * 
 * 此API支持分页，并且只返回基本信息，不包含完整的promptTemplate
 * 这样可以防止一次性抓取所有数据
 */
export async function GET(req: NextRequest) {
  try {
    // 获取请求参数
    const searchParams = req.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 20); // 限制最大返回数量为20
    
    // 获取所有translators（来自 temp 数据源）
    const allTranslators = await listTranslatorsTemp();
    
    // 计算分页
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedTranslators = allTranslators.slice(startIndex, endIndex);
    
    // 移除敏感数据 - 不返回完整的promptTemplate
    const safeTranslators = paginatedTranslators.map(translator => ({
      id: translator.id,
      name: translator.name,
      shortDescription: translator.shortDescription,
      // 只返回promptTemplate的摘要，或者不返回
      promptTemplateSummary: null
    }));
    
    // 返回分页数据和元信息
    const res = NextResponse.json({
      translators: safeTranslators,
      pagination: {
        page,
        limit,
        total: allTranslators.length,
        totalPages: Math.ceil(allTranslators.length / limit),
        hasMore: endIndex < allTranslators.length
      }
    });
    res.headers.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
    return res;
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch translators' },
      { status: 500 }
    );
  }
} 
