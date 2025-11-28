#!/usr/bin/env python3
"""
将大JSON文件按ID分割成独立的小文件
每个翻译器保存到 translator_data/{id}/en.json
"""

import json
import os
import sys
from pathlib import Path
from datetime import datetime

def split_translators_by_id(source_file, output_dir):
    """
    将翻译器数据按ID分割成独立文件

    Args:
        source_file: 源JSON文件路径
        output_dir: 输出目录路径
    """
    print(f"源文件: {source_file}")
    print(f"输出目录: {output_dir}")
    print("=" * 60)

    # 创建输出目录（如果不存在）
    Path(output_dir).mkdir(parents=True, exist_ok=True)

    try:
        # 读取源文件
        print("正在读取源文件...")
        with open(source_file, 'r', encoding='utf-8') as f:
            data = json.load(f)

        translators = data.get('translators', [])
        total_count = len(translators)

        print(f"找到 {total_count} 个翻译器")
        print("\n开始分割...")

        # 统计信息
        success_count = 0
        error_count = 0
        errors = []

        # 当前时间戳
        timestamp = datetime.now().isoformat()

        # 遍历所有翻译器
        for idx, translator in enumerate(translators, 1):
            try:
                # 获取翻译器ID
                translator_id = translator.get('id')
                if not translator_id:
                    error_count += 1
                    errors.append(f"索引 {idx}: 缺少ID")
                    continue

                # 创建翻译器目录
                translator_dir = Path(output_dir) / translator_id
                translator_dir.mkdir(parents=True, exist_ok=True)

                # 准备数据
                # 添加元数据
                enhanced_data = {
                    "id": translator_id,
                    "name": translator.get('name', ''),
                    "shortDescription": translator.get('shortDescription', ''),
                    "description": translator.get('description', ''),
                    "promptTemplate": translator.get('promptTemplate', ''),
                    "category": translator.get('category', 'miscellaneous'),  # 默认分类
                    "createdAt": timestamp,
                    "updatedAt": timestamp,
                    "metadata": {
                        "migratedFrom": "translators-setting.json",
                        "migratedAt": timestamp,
                        "originalIndex": idx - 1
                    }
                }

                # 如果有额外的字段，也保留
                for key, value in translator.items():
                    if key not in ['id', 'name', 'shortDescription', 'description', 'promptTemplate']:
                        enhanced_data[key] = value

                # 写入 en.json 文件
                output_file = translator_dir / "en.json"
                with open(output_file, 'w', encoding='utf-8') as f:
                    json.dump(enhanced_data, f, ensure_ascii=False, indent=2)

                success_count += 1

                # 显示进度
                if idx % 50 == 0 or idx == total_count:
                    print(f"进度: {idx}/{total_count} ({idx/total_count*100:.1f}%)")

            except Exception as e:
                error_count += 1
                errors.append(f"索引 {idx} (ID: {translator.get('id', 'unknown')}): {str(e)}")

        # 创建索引文件
        print("\n创建索引文件...")
        index_data = {
            "translators": [],
            "metadata": {
                "total": total_count,
                "successful": success_count,
                "errors": error_count,
                "migratedAt": timestamp,
                "sourceFile": source_file
            }
        }

        # 收集所有翻译器的基本信息
        for translator in translators:
            translator_id = translator.get('id')
            if translator_id:
                index_data["translators"].append({
                    "id": translator_id,
                    "name": translator.get('name', ''),
                    "shortDescription": translator.get('shortDescription', ''),
                    "category": translator.get('category', 'miscellaneous')
                })

        # 保存索引文件
        index_file = Path(output_dir) / "index.json"
        with open(index_file, 'w', encoding='utf-8') as f:
            json.dump(index_data, f, ensure_ascii=False, indent=2)

        # 显示结果
        print("\n" + "=" * 60)
        print("分割完成!")
        print(f"✅ 成功处理: {success_count} 个")
        print(f"❌ 错误: {error_count} 个")

        if errors:
            print("\n错误详情:")
            for error in errors[:10]:  # 只显示前10个错误
                print(f"  - {error}")
            if len(errors) > 10:
                print(f"  ... 还有 {len(errors) - 10} 个错误")

        # 验证输出
        print("\n验证输出:")
        output_path = Path(output_dir)
        created_dirs = [d for d in output_path.iterdir() if d.is_dir()]
        print(f"创建的翻译器目录: {len(created_dirs)}")

        # 显示前10个翻译器目录
        print("\n前10个翻译器目录:")
        for i, dir_path in enumerate(sorted(created_dirs)[:10]):
            en_file = dir_path / "en.json"
            size = en_file.stat().st_size if en_file.exists() else 0
            print(f"  {i+1:2d}. {dir_path.name}/ ({size:,} bytes)")

        return success_count, error_count

    except Exception as e:
        print(f"\n❌ 错误: {e}")
        return 0, 1

def generate_summary_report(output_dir):
    """生成总结报告"""
    print("\n生成总结报告...")

    report_file = Path(output_dir) / "migration_report.txt"

    # 统计文件大小
    output_path = Path(output_dir)
    total_size = 0
    file_count = 0

    for json_file in output_path.rglob("*.json"):
        total_size += json_file.stat().st_size
        file_count += 1

    avg_size = total_size / file_count if file_count > 0 else 0

    report = f"""
翻译器迁移报告
=============

迁移时间: {datetime.now().isoformat()}

统计信息:
---------
- 创建的文件数: {file_count}
- 总大小: {total_size / (1024*1024):.2f} MB
- 平均每个文件: {avg_size / 1024:.2f} KB

文件结构:
---------
translator_data/
├── index.json          # 索引文件
├── migration_report.txt # 本报告
└── {{translator-id}}/
    └── en.json         # 翻译器数据

下一步:
------
1. 验证生成的文件是否正确
2. 处理本地化数据（如果有）
3. 创建测试脚本验证迁移结果
4. 准备集成到主项目
"""

    with open(report_file, 'w', encoding='utf-8') as f:
        f.write(report)

    print(f"✅ 报告已保存到: {report_file}")

if __name__ == "__main__":
    source_file = "translators-setting-backup.json"
    output_dir = "translator_data"

    # 执行分割
    success, errors = split_translators_by_id(source_file, output_dir)

    if success > 0:
        # 生成报告
        generate_summary_report(output_dir)

        print("\n" + "=" * 60)
        print("✅ 迁移成功完成!")
        print(f"\n输出目录: {output_dir}")
        print(f"可以查看以下文件:")
        print(f"  - {output_dir}/index.json (索引)")
        print(f"  - {output_dir}/migration_report.txt (报告)")
        sys.exit(0)
    else:
        print("\n❌ 迁移失败!")
        sys.exit(1)