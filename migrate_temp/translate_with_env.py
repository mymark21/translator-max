#!/usr/bin/env python3
"""
使用本地env文件的JSON翻译器
自动读取.env文件中的配置
"""

import json
import os
import sys
import argparse
from pathlib import Path
from typing import Dict, Any, Optional
import openai
from openai import OpenAI
from dotenv import load_dotenv

# 加载当前目录的.env文件
load_dotenv()

class JSONTranslatorWithEnv:
    """使用本地env配置的JSON翻译器"""

    def __init__(self, env_file: str = ".env"):
        """
        从环境变量初始化翻译器

        Args:
            env_file: .env文件路径
        """
        # 重新加载.env文件
        load_dotenv(env_file)

        self.api_key = os.getenv('API_KEY')
        self.base_url = os.getenv('API_BASE_URL', 'https://api.deepseek.com')
        self.model = os.getenv('API_MODEL', 'deepseek-chat')

        if not self.api_key:
            print(f"❌ 错误: 在.env文件中找不到API_KEY")
            print(f"请确保.env文件包含:")
            print(f"  API_KEY=your-api-key")
            print(f"  API_BASE_URL=your-base-url")
            print(f"  API_MODEL=your-model-name")
            sys.exit(1)

        print(f"使用配置:")
        print(f"  API Base URL: {self.base_url}")
        print(f"  Model: {self.model}")
        print(f"  API Key: {self.api_key[:20]}...")

        self.client = OpenAI(
            api_key=self.api_key,
            base_url=self.base_url
        )

    def create_translation_prompt(self, json_data: Dict, target_lang: str) -> str:
        """创建翻译提示词"""
        language_map = {
            'es': 'Spanish',
            'fr': 'French',
            'de': 'German',
            'zh-tw': 'Traditional Chinese',
            'it': 'Italian',
            'pt': 'Portuguese',
            'ja': 'Japanese',
            'ko': 'Korean'
        }

        target_language = language_map.get(target_lang, target_lang)

        prompt = f"""你是一名{target_language}地道且有文化敏感度的专业译者，专注于Web应用的本地化。

请将以下JSON对象从英文翻译成{target_language}。

翻译原则：
- 不要逐字直译，优先保证意思准确、表达自然、符合目标语言母语者的说话习惯
- 充分理解原文的语境、语气、场景和潜台词，用地道、流畅、简洁的目标语言重新表达
- 遇到{target_language}成语、俚语、梗或文化相关内容时，用对方文化中功能等价的表达
- 如果直译和意译都可行，优先选择读起来像母语者写的版本，避免"机器味"翻译
- 翻译输出只给出译文本身，不要解释

重要规则：
1. 返回有效的JSON对象 - 整个响应必须是可以解析的有效JSON
2. 保持JSON结构不变 - 不要修改任何键、字段顺序或数据类型
3. 只翻译字符串值 - 翻译文本内容，保持所有键不变
4. 不要翻译这些字段：id, createdAt, updatedAt, category，以及metadata内的所有内容
5. name字段必须翻译 - name字段是翻译器的标题，必须翻译成目标语言，不可以保留为英语
6. 保持Markdown格式 - 保留所有Markdown语法（标题、粗体、斜体、列表、表格、代码块、链接）
7. 正确转义特殊字符 - 确保引号、反斜杠和其他JSON特殊字符正确转义
8. 保持技术术语 - 仅对真正需要保留原文的技术术语和品牌名称保持不变

要翻译的JSON对象：
```json
{json.dumps(json_data, ensure_ascii=False, indent=2)}
```

输出格式要求：只返回翻译后的JSON对象，必须是有效的JSON格式，不要包含任何额外的文本或解释。"""

        return prompt

    def translate_json(self, json_data: Dict, target_lang: str) -> Dict:
        """翻译JSON数据"""
        prompt = self.create_translation_prompt(json_data, target_lang)

        try:
            # 调用API，强制JSON输出
            print("🔄 正在调用API...")
            response = self.client.chat.completions.create(
                model=self.model,
                response_format={"type": "json_object"},
                messages=[
                    {
                        "role": "system",
                        "content": "You are a professional JSON translator. Always return valid JSON that maintains the original structure. Your response must be in JSON format."
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                temperature=0.3,
                max_tokens=8000
            )

            print("✅ API响应成功")
            print(f"📊 Token使用情况: {response.usage}")

            # 获取响应 - 由于设置了response_format，API返回纯JSON
            response_text = response.choices[0].message.content.strip()
            print(f"📝 响应长度: {len(response_text)} 字符")

            print("⏳ 正在解析JSON...")
            translated_data = json.loads(response_text)
            print("✅ JSON解析成功")

            return translated_data

        except json.JSONDecodeError as e:
            print(f"❌ JSON解析错误: {e}")
            print("原始响应:", response_text[:500] + "..." if len(response_text) > 500 else response_text)
            return json_data
        except Exception as e:
            print(f"❌ 翻译错误: {e}")
            return json_data

    def translate_json_file(self, input_file: str, output_file: str, target_lang: str) -> bool:
        """翻译JSON文件"""
        print(f"\n开始翻译文件: {input_file}")
        print(f"目标语言: {target_lang}")
        print(f"输出文件: {output_file}")
        print("-" * 60)

        try:
            # 读取输入文件
            with open(input_file, 'r', encoding='utf-8') as f:
                data = json.load(f)

            print(f"读取成功，开始整体翻译...")

            # 翻译数据
            translated_data = self.translate_json(data, target_lang)

            # 写入输出文件
            Path(output_file).parent.mkdir(parents=True, exist_ok=True)
            with open(output_file, 'w', encoding='utf-8') as f:
                json.dump(translated_data, f, ensure_ascii=False, indent=2)

            print("-" * 60)
            print(f"✅ 翻译完成！")
            print(f"输出文件: {output_file}")

            # 简单对比展示
            if 'name' in data:
                print(f"\n示例翻译:")
                print(f"  原文: {data.get('name', 'N/A')}")
                print(f"  译文: {translated_data.get('name', 'N/A')}")

            return True

        except Exception as e:
            print(f"\n❌ 翻译失败: {e}")
            return False

def main():
    """主函数"""
    parser = argparse.ArgumentParser(description='使用.env配置的JSON翻译器')
    parser.add_argument('input_file', help='输入的JSON文件路径')
    parser.add_argument('--lang', '--target-language', dest='target_lang',
                        required=True, help='目标语言代码 (es, fr, de, zh-tw, etc.)')
    parser.add_argument('--env', default='.env', help='env文件路径（默认.env）')
    parser.add_argument('--output', help='输出文件路径（默认在输入文件同目录）')

    args = parser.parse_args()

    # 创建翻译器
    translator = JSONTranslatorWithEnv(env_file=args.env)

    # 确定输出文件路径
    if args.output:
        output_file = args.output
    else:
        input_path = Path(args.input_file)
        output_file = str(input_path.parent / f"{input_path.stem}_{args.target_lang}.json")

    # 执行翻译
    success = translator.translate_json_file(
        input_file=args.input_file,
        output_file=output_file,
        target_lang=args.target_lang
    )

    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()
