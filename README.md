# 刘业鹏作品集 · 主站开发分支

[正式网站](https://liuyepengdesign.cn) 的发布内容位于 main。dev 保存主站和玻璃组件的开发源码。两个分支的目录布局不同，请勿直接把 dev 合并到 main。

## 本地开发

使用 Node.js 24，在仓库根目录执行以下命令。

1. 首次安装依赖用 `npm run setup`。
2. 运行 `npm run check` 独立编译并比对三个组件及背景图。
3. 运行 `npm run build` 重新生成主站、分类页和作品详情，并初始化 portfolio/site-dist。
4. 运行 `npm test` 和 `npm run smoke` 检查发布保护、同步、悬浮导航和设置面板。
5. 运行 `node portfolio/_serve.js 8080`，浏览器打开 http://127.0.0.1:8080/ 。手机导航预览可加 ?nav=bottom。

## 发布

向 dev 提交修改前逐项核对差异。请勿提交本地反馈、未公开素材、内部文档或凭据。组件源码在 components，主站在 portfolio。改动后同步更新相关缓存版本。

构建后运行 `node portfolio/_pub.mjs` 只读预览差异。仅在站点负责人确认后使用预览生成的发布命令，将 portfolio/site-dist 的新增和修改提交到 main。远端独有文件会保留。Studio 和独立相册不在当前发布清单中。
