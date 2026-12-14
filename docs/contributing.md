# 贡献与本地化指南

**简体中文** | [English](./en/contributing.md) | [日本語](./ja/contributing.md)

感谢你愿意参与改进 `milthm-calculator-web`！以下是日常开发、数据更新、翻译维护与测试发布的标准流程。

---

## 1. 本地运行与调试

无需任何构建步骤，在仓库根目录启动本地静态服务器即可：

```bash
python3 -m http.server 8000
```

然后打开浏览器访问：
- 主页：`http://localhost:8000/`
- 使用说明：`http://localhost:8000/usage/usage.html`
- Milkloud 帮助：`http://localhost:8000/usage/milkloud.html`
- 存档解析器：`http://localhost:8000/prefedit.html`
- Milthm Wiki：`http://localhost:8000/wiki/index.html#/`

---

## 2. 修改主页模板（重要）

**请勿只编辑 `index.html`！**

`index.html` 是由 `push.py` 从 `index.model.html` 生成的（会自动为本地 JS 脚本注入 `?ver=!##<hash>##!` 缓存刷新参数）。修改主页结构或引入脚本时，请：

1. 编辑 `index.model.html`
2. 运行以下命令重新生成 `index.html`：
   ```bash
   python3 push.py --build-only
   ```

---

## 3. 更新曲目定数与 Wiki 数据

1. 更新 `resources/resources.json` 中的曲目与谱面定数信息。
2. 如需更新 `js/constant.js`：
   ```bash
   cd js && python3 constant.py
   ```
3. 如需批量刷新曲目页与 Wiki：
   ```bash
   python3 resources/updata.py
   ```

---

## 4. 添加或改进翻译（i18n）

目前全站支持 **9 种语言**：`zh`、`zh-tw`、`en`、`ja`、`ko`、`ru`、`es`、`it`、`vi`。

### 主页与 Milkloud 界面文案
- 编辑根目录下的 `lang.json`。
- 请确保 9 种语言拥有完全一致的 key 集合（单元测试会自动校验）。

### 用户使用文档（`usage/`）
- 使用说明正文：`usage/docs/guide/<lang>.md`
- Milkloud 令牌帮助：`usage/docs/milkloud/<lang>.md`
- 顶栏导航与 Reality 对照表控件文案：`usage/viewer.js` 中的 `UI_STRINGS`。
- **目录锚点规则**：渲染器会将标题转为小写、移除标点符号并把连续空白替换为 `-`。编写目录链接后请运行测试脚本验证所有页内锚点有效。

---

## 5. 提交前测试检查

提交 PR 前请运行以下两项零依赖 Node.js 测试，确保全部通过：

```bash
node tests/calc.test.cjs
node wiki/tests/regression.cjs
```
