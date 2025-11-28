#!/usr/bin/env python3
"""
JSON文件整体翻译器 v2.0
将整个JSON对象一次性翻译，保持上下文一致性

使用方法:
    python3 translate_json_v2.py input.json --lang es
    python3 translate_json_v2.py input.json --target-language fr --api-key YOUR_KEY
"""

import json
import os
import sys
import argparse
from pathlib import Path
from typing import Dict, Any, Optional
import openai
from openai import OpenAI

class JSONTranslatorV2:
    """JSON文件整体翻译器"""

    def __init__(self, api_key: str, base_url: str = "https://api.deepseek.com", model: str = "deepseek-chat"):
        """
        初始化翻译器

        Args:
            api_key: DeepSeek API密钥
            base_url: API基础URL
            model: 使用的模型名称
        """
        self.client = OpenAI(
            api_key=api_key,
            base_url=base_url
        )
        self.model = model

    def create_translation_prompt(self, json_data: Dict, target_lang: str) -> str:
        """
        创建翻译提示词

        Args:
            json_data: 要翻译的JSON数据
            target_lang: 目标语言代码

        Returns:
            完整的提示词
        """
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

        # 构建简洁的翻译指令
        prompt = f"""你是一名地道且有文化敏感度的专业译者，专注于Web应用的本地化。

请将以下JSON对象从英文翻译成{target_language}。

翻译原则：
- 不要逐字直译，优先保证意思准确、表达自然、符合目标语言母语者的说话习惯
- 充分理解原文的语境、语气、场景和潜台词，用地道、流畅、简洁的目标语言重新表达
- 遇到成语、俚语、梗或文化相关内容时，用对方文化中功能等价的表达
- 如果直译和意译都可行，优先选择读起来像母语者写的版本，避免"机器味"翻译
- 翻译输出只给出译文本身，不要解释

重要规则：
1. 返回有效的JSON对象 - 整个响应必须是可以解析的有效JSON
2. 保持JSON结构不变 - 不要修改任何键、字段顺序或数据类型
3. 只翻译字符串值 - 翻译文本内容，保持所有键不变
4. 不要翻译这些字段：id, createdAt, updatedAt, category，以及metadata内的所有内容
5. name字段必须翻译 - name字段是翻译器的标题，必须翻译成目标语言，不可以保留为英语
5. 保持Markdown格式 - 保留所有Markdown语法（标题、粗体、斜体、列表、表格、代码块、链接）
6. 正确转义特殊字符 - 确保引号、反斜杠和其他JSON特殊字符正确转义
7. 保持技术术语 - 品牌名称、技术术语和代码片段除非有通用翻译否则保持不变

要翻译的JSON对象：
```json
{json.dumps(json_data, ensure_ascii=False, indent=2)}
```

输出格式要求：只返回翻译后的JSON对象，必须是有效的JSON格式，不要包含任何额外的文本或解释。"""

        return prompt

    def translate_json(self, json_data: Dict, target_lang: str) -> Dict:
        """
        翻译JSON数据

        Args:
            json_data: 要翻译的JSON数据
            target_lang: 目标语言代码

        Returns:
            翻译后的JSON数据
        """
        # 创建提示词
        prompt = self.create_translation_prompt(json_data, target_lang)

        try:
            # 调用API，强制JSON输出
            response = self.client.chat.completions.create(
                model=self.model,
                response_format={"type": "json_object"},  # 强制输出JSON格式
                messages=[
                    {
                        "role": "system",
                        "content": "You are a professional JSON translator. Always return valid JSON that maintains the original structure. Your response must be in JSON format."
                    },
                    {
                        "role": "user",
                        "content": prompt + "\n\nOutput format: JSON"
                    }
                ],
                temperature=0.3,  # 保持一致性
                max_tokens=8000  # 足够大的token限制
            )

            # 获取响应 - 由于设置了response_format，OpenAI保证返回有效JSON
            response_text = response.choices[0].message.content.strip()

            # 直接解析JSON（不需要清理markdown，因为response_format强制输出纯JSON）
            translated_data = json.loads(response_text)

            # 验证结构是否保持一致
            def validate_structure(original, translated, path=""):
                errors = []

                if type(original) != type(translated):
                    errors.append(f"{path}: Type mismatch (expected {type(original)}, got {type(translated)})")
                    return errors

                if isinstance(original, dict):
                    for key in original:
                        if key not in translated:
                            errors.append(f"{path}.{key}: Missing key in translation")
                        else:
                            errors.extend(validate_structure(original[key], translated[key], f"{path}.{key}" if path else key))
                    for key in translated:
                        if key not in original:
                            errors.append(f"{path}.{key}: Extra key in translation")
                elif isinstance(original, list):
                    if len(original) != len(translated):
                        errors.append(f"{path}: Length mismatch (expected {len(original)}, got {len(translated)})")
                    for i in range(min(len(original), len(translated))):
                        errors.extend(validate_structure(original[i], translated[i], f"{path}[{i}]"))

                return errors

            # 验证翻译结果
            validation_errors = validate_structure(json_data, translated_data)

            if validation_errors:
                print("⚠️ 翻译结果验证警告:")
                for error in validation_errors[:5]:  # 只显示前5个错误
                    print(f"  - {error}")
                if len(validation_errors) > 5:
                    print(f"  ... 还有 {len(validation_errors) - 5} 个错误")
                print("\n使用原始结构作为基础...")

            return translated_data

        except json.JSONDecodeError as e:
            print(f"❌ JSON解析错误: {e}")
            print("原始响应:", response_text[:500] + "..." if len(response_text) > 500 else response_text)
            return json_data  # 返回原始数据
        except Exception as e:
            print(f"❌ 翻译错误: {e}")
            return json_data  # 返回原始数据

    def translate_json_file(self, input_file: str, output_file: str, target_lang: str) -> bool:
        """
        翻译JSON文件

        Args:
            input_file: 输入文件路径
            output_file: 输出文件路径
            target_lang: 目标语言代码

        Returns:
            是否成功
        """
        print(f"开始翻译文件: {input_file}")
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
    parser = argparse.ArgumentParser(description='JSON文件整体翻译器 v2.0')
    parser.add_argument('input_file', help='输入的JSON文件路径')
    parser.add_argument('--lang', '--target-language', dest='target_lang',
                        required=True, help='目标语言代码 (es, fr, de, zh-tw, etc.)')
    parser.add_argument('--api-key', help='DeepSeek API密钥')
    parser.add_argument('--base-url', default='https://api.deepseek.com',
                        help='API基础URL')
    parser.add_argument('--model', default='deepseek-chat',
                        help='使用的模型')
    parser.add_argument('--output', help='输出文件路径（默认在输入文件同目录）')

    args = parser.parse_args()

    # 获取API密钥
    api_key = (args.api_key or
               os.getenv('NEXT_PUBLIC_DEEPSEEK_API_KEY') or
               os.getenv('DEEPSEEK_API_KEY'))

    if not api_key:
        print("❌ 错误: 请提供API密钥")
        print("方法1: 使用 --api-key 参数")
        print("方法2: 设置环境变量 NEXT_PUBLIC_DEEPSEEK_API_KEY")
        print("方法3: 设置环境变量 DEEPSEEK_API_KEY")
        sys.exit(1)

    # 确定输出文件路径
    if args.output:
        output_file = args.output
    else:
        input_path = Path(args.input_file)
        output_file = str(input_path.parent / f"{input_path.stem}_{args.target_lang}.json")

    # 创建翻译器并执行翻译
    translator = JSONTranslatorV2(
        api_key=api_key,
        base_url=args.base_url,
        model=args.model
    )

    success = translator.translate_json_file(
        input_file=args.input_file,
        output_file=output_file,
        target_lang=args.target_lang
    )

    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()
