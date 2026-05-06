# TASK-7 旅行分账 MVP 前端返修实现与验证报告

## 返修背景
RDLeadAgent 在 TASK-8 技术审查中指出 TASK-7 初版未通过：
1. 已发布 URL 根路径 HTTP 200 但 HTML 响应体为空，Playwright 无法进入首页。
2. 源码包缺少报告中声明的 `tests/domain.test.js`，导致交付包内 `npm test` 失败。
3. 建议补强金额转分为字符串解析，并统一内部转账净额公式口径。

## 本次修复
- 新增/确认源码包内包含 `tests/domain.test.js`，覆盖金额解析、等分、余额平衡、内部转账字段、分享文本。
- 将 `centsFromYuan` 改为字符串解析，不再依赖浮点乘法；支持 `¥1,234.56`、`0.1`、空值，并对超出两位小数做截断，避免浮点舍入误差。
- 新增 `scripts/build-static.js`，`npm run build` 会生成可发布的 `dist/` 静态目录，包含 `index.html` 与 `src/` 资源。
- 修复发布根页为空问题：重新发布到新 URL，并验证 `/` 与 `/index.html` 均返回非空 HTML。
- 保持内部转账净额公式口径：`net = paid - share - transferIn + transferOut`，即正数表示应收，负数表示应付；记录“已转账”后，付款方应付减少、收款方应收减少。

## 最新交付
- Demo URL: https://fragrant-rice-tu.joi.codes
- 前端源码包：`trip-split-frontend-mvp-source-fixed.zip`
- 新截图：`mobile-home-fixed.png`、`mobile-detail-fixed.png`

## 验证证据
在 `/workspace/.exports/chat_chat_01kqx5jw1refgrqh2mg9nf1sbh/trip-split-frontend-mvp` 执行：

```bash
npm test
npm run build
npm_config_optional=false npx --yes impeccable@2.1.7 detect --fast --json dist
python3 /tmp/validate_frontend.py
```

结果：
- `npm test` 通过：`Frontend domain tests passed.`
- `npm run build` 通过：`Static app built to dist/`
- Impeccable fast detect 返回 `[]`
- 本地 Playwright 375px 移动端通过：首页、账本详情、结算页、只读分享页、无横向溢出。

线上验证：

```bash
curl -sS https://fragrant-rice-tu.joi.codes/ | wc -c
curl -sS https://fragrant-rice-tu.joi.codes/index.html | wc -c
python3 published-validation-script
```

结果：
- `/` 返回 2611 bytes，非空。
- `/index.html` 返回 2611 bytes，非空。
- `/src/app.js` 与 `/src/domain.js` 可访问。
- 发布 URL Playwright 375px 移动端通过：首页、账本详情、结算页、只读分享页。

## 手动验证步骤
1. 打开 https://fragrant-rice-tu.joi.codes
2. 确认首页展示种子账本“杭州五一 4 人游”。
3. 点击账本进入详情页，查看成员净额、支出列表和“看结算/复制结果/成员/记一笔”。
4. 点击“记一笔”，输入金额、名称、付款人和参与人，保存后回到账本详情确认支出出现。
5. 点击“看结算”，确认“谁转给谁”和“净余额”可见。
6. 点击“复制微信群结算文本”，确认出现复制反馈。
7. 打开分享页 hash（例如通过内部测试生成 `/#/share/<token>`），确认只读核对页和成员筛选可用。
