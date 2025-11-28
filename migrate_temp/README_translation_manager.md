# 综合翻译管理器使用说明

这个Python脚本（`comprehensive_translation_manager.py`）是一个完整的翻译管理系统，支持：
- 进度跟踪和恢复
- 断点续传
- 批量翻译
- 错误处理

## 功能特性

1. **进度跟踪**: 自动维护 `processing.csv` 文件，记录每个翻译器的翻译状态
2. **断点续传**: 支持中断后继续，从上次停止的地方开始
3. **批量处理**: 可以翻译所有或指定的语言
4. **错误恢复**: 失败的翻译会记录日志，可以重新运行
5. **实时更新**: 每完成一个翻译立即保存进度

## 使用方法

### 1. 安装依赖
```bash
pip install requests
```

### 2. 配置环境变量（可选）
设置MyMemory API邮箱，可以获得更高的每日配额：
```bash
export MYMEMORY_EMAIL="your-email@example.com"
```

### 3. 运行脚本

#### 翻译所有语言
```bash
python comprehensive_translation_manager.py
```

#### 翻译指定语言
```bash
# 只翻译西班牙语和法语
python comprehensive_translation_manager.py es fr

# 翻译德语
python comprehensive_translation_manager.py de
```

### 4. 中断和恢复

- **中断**: 按 `Ctrl+C` 可以随时中断，进度会自动保存
- **恢复**: 重新运行脚本，会自动从上次停止的地方继续

## 输出文件

1. **processing.csv**: 主要进度跟踪文件
   ```
   main_id,en,es,fr,de,zh-tw,it,pt,ja,ko
   translator-1,done,done,,,...
   translator-2,done,,done,....
   ```

2. **translation.log**: 详细的翻译日志
   - 记录所有翻译活动
   - 错误信息
   - 进度更新

3. **processing.csv.bak**: 进度文件的备份

## 语言代码映射

| 代码 | 语言 | 英文名 |
|------|------|--------|
| es   | 西班牙语 | Spanish |
| fr   | 法语 | French |
| de   | 德语 | German |
| zh-tw| 繁体中文 | Traditional Chinese |
| it   | 意大利语 | Italian |
| pt   | 葡萄牙语 | Portuguese |
| ja   | 日语 | Japanese |
| ko   | 韩语 | Korean |

## 工作流程

1. **初始化**:
   - 扫描 `translator_data` 目录，获取所有翻译器
   - 读取现有的 `processing.csv`（如果存在）

2. **处理每个语言**:
   - 找出需要翻译的翻译器（没有完成标记的）
   - 按顺序翻译每个翻译器的内容
   - 每完成一个翻译立即更新进度文件

3. **翻译过程**:
   - 加载英文源数据
   - 翻译 `description` 和 `examples` 字段
   - 保存为目标语言的 JSON 文件
   - 更新进度标记为 "done"

4. **错误处理**:
   - 翻译失败会记录错误但不会中断整个过程
   - 支持重试机制（最多3次）
   - 失败的翻译可以重新运行

## 监控和日志

脚本运行时会输出详细日志，包括：
- 当前处理的翻译器
- 翻译进度（例如：[10/100]）
- 成功/失败统计
- 最终统计报告

## 示例输出

```
2024-01-01 10:00:00 - INFO - Found 657 translators
2024-01-01 10:00:01 - INFO - Loaded progress for 657 translators
2024-01-01 10:00:02 - INFO - Found 654 pending translations for es
2024-01-01 10:00:03 - INFO - Starting translation for Spanish (es)
2024-01-01 10:00:04 - INFO - [1/654] Processing translator-1
2024-01-01 10:00:05 - INFO - Translating description for translator-1
2024-01-01 10:00:06 - INFO - Saved translation to translator_data/translator-1/es.json
2024-01-01 10:00:07 - INFO - ✓ Successfully translated translator-1
...
2024-01-01 10:30:00 - INFO - Translation summary for es:
2024-01-01 10:30:00 - INFO -   Successfully translated: 654
2024-01-01 10:30:00 - INFO -   Failed: 0
2024-01-01 10:30:00 - INFO -   Total processed: 654
```

## 注意事项

1. 确保有稳定的网络连接（使用在线翻译API）
2. MyMemory API有每日配额限制（建议设置邮箱）
3. 大量翻译可能需要较长时间，建议分批处理
4. 定期检查 `translation.log` 了解详细进度

## 归档（archive）

为保持目录整洁、避免与主脚本混淆，以下探索/迭代或测试类脚本已移至 `migrate_temp/archive/`，它们不影响主流程运行，需要时可从归档目录使用：

- analyze_json.py
- count_translators.py
- split_translators.py
- translate_json.py
- translate_json_v2.py
- test_progress_display.py
- test_env_translation.py
- test_json_format.py
- test_translate.py
- test_translate_v2.py
- test_translate_v3.py
- test_translate_native.py

提示：主流程依赖的文件包括 `comprehensive_translation_manager.py`、`translate_with_env.py`、`.env`、`processing.csv`、`translator_data/`、`translation.log`，请勿移动或删除。
