import { NextRequest, NextResponse } from 'next/server';
import { getTranslatorById } from '../../../../data/translators';

/**
 * 单个Translator API - 获取单个translator数据
 * 
 * 此API返回单个translator的信息，但不包含完整的promptTemplate
 * 完整promptTemplate只在实际使用时才通过受保护的API提供
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;
    
    // 获取translator
    const translator = getTranslatorById(id);
    
    if (!translator) {
      return NextResponse.json(
        { error: 'Translator not found' },
        { status: 404 }
      );
    }
    
    // 返回安全版本 - 不包含完整promptTemplate
    const safeTranslator = {
      id: translator.id,
      name: translator.name,
      description: translator.description,
      shortDescription: translator.shortDescription,
      // 只返回promptTemplate的摘要
      promptTemplateSummary: translator.promptTemplate 
        ? `${translator.promptTemplate.substring(0, 50)}...` 
        : null
    };
    
    return NextResponse.json(safeTranslator);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch translator' },
      { status: 500 }
    );
  }
} 