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

构建后运行 `node portfolio/_pub.mjs` 只读预览差异。仅在站点负责人确认后使用预览生成的发布命令，将 portfolio/site-dist 的新增和修改提交到 main。远端独有文件会保留。发布目录包含独立图集和 Studio 精选页。只同步 studio/index.html，原始工作室工程不得放进发布目录。

## 发布前验收

首次运行或更新依赖后执行 `npm run setup` 和 `npm run browser`。如果使用已有的 Chromium，可设置环境变量 PREVIEW_CHROME 指向可执行文件，省略第二步。

- `npm run preview` 只读预览已构建的发布目录。它不提供后台 API，不包含本地专用文件。先执行构建，浏览器打开终端提示的本机地址。
- `npm run accept` 依次检查组件一致性、生成页面、执行离线测试、检查组件交互，最后以 Chromium 验收发布目录。组件改动后先运行 `npm run build`，核对预期差异后再验收。
- `npm run qa` 仅执行最后一步。打开 preview-report/index.html 可查看本轮截图、缺失路径、失败原因及通过项目。测试数据在 preview-report/result.json。报告不提交到仓库。

检查所有已生成 HTML 的状态、标题和静态引用，在五种视口与导航组合下检查首页、建筑分类、首钢项目和联系页。桌面搜索验证首钢结果，手机搜索开合测试只验证输入和收起。平板与默认手机布局仅作页面检查。浏览器模拟无法覆盖真机和 Safari 的全部行为。

脚本遇到新增的缺失资源、页面脚本异常或交互断言失败时返回非零退出码。qa/known.json 已清空。主站无图项目保留文字介绍。验收后还需人工检查遮挡、字号、动效和实际内容。以上命令不会发布网站。

## 作品和图集

主站的单图封面沿用 images/projects 下的项目标识。多图作品可放到 portfolio/images/album 下的同名子目录，文件用两位序号排序。Studio 精选清单使用 portfolio/studio-projects.json，重建时按标识复用主站相册。请核对图片使用授权和项目归属后再提交。

静态预览与线上页面通过邮件草稿收集反馈，需要访客确认发送。仅本地编辑服务器将反馈写入本地文件。验收脚本不会发送邮件。

## 手机底栏

在页面 URL 后加 `?nav=bottom` 使用底栏，`?nav=side` 恢复侧栏。底栏的入口、分类高亮和触摸处理在 components/float-nav-glass/src/tabbar.jsx。修改时同步更新首页与 portfolio/js/m-shell.js 的组件版本及 build-pages.js 中的资源版本。

构建后可用 `node qa/tabbar.mjs` 单独检查底栏。脚本通过 Chromium 触摸事件验证轻触阈值、镜片位置、拖动、取消、历史返回和作品分类。另检查连续激活入口与减少动态效果。深色模式截图保存在 preview-report 中。

### 桌面悬浮导航

构建后运行 `node qa/desktop.mjs` 检查首页避让、短窗口滚动、收展、拖动吸附、Esc 取消和分类预览。可通过 PREVIEW_CHROME 指定 Chromium 路径。该检查已纳入 `npm run accept`。

### 手机底栏模式下的搜索

首页与子页通过 js/m-shell.js 检索 SITE_WORKS。输入多个词时用空格分隔，结果需包含所有关键词。点击作品或按回车进入详情，清空按钮保留搜索面板。构建后可运行 `node qa/search.mjs` 检查三种手机宽度下的搜索与跳转。

### 设置面板

首页和导航栏跟随站点默认值或已保存的偏好。背景上的勾号表示已应用，描边表示当前选择，关闭面板会放弃未应用的背景。构建后可运行 `node qa/settings.mjs` 验证小屏布局、焦点返回和偏好保存。

### 外观与深色模式

设置中的「全站深色模式」由 lpf.theme.dark 保存，默认关闭。开启时同步显示深色玻璃，关闭后恢复 lpf.glass.dark 的独立选择。Studio 读取同一全站偏好，图集保留原有深色看图界面。构建后运行 `node qa/theme.mjs` 验证主题切换、跨页保留与桌面搜索跳转。

### 响应式布局

宽度不超过 1000 CSS 像素时，首页使用与子页一致的抽屉菜单，可通过 `?nav=bottom` 改用底栏。超过 1000 像素时使用桌面导航，缩回窄屏会恢复之前的底栏偏好。构建后运行 `node qa/responsive.mjs` 验证旋转、跨断点缩放、海报内容、抽屉跳转与搜索收起。

### iPad 导航

iPad 与启用桌面网站的 iPadOS 使用双倍侧栏，默认收起，已保存的展开偏好优先。宽屏固定保留收起栏的位置，展开时覆盖正文，列表内部可滚动。窄屏抽屉为关闭按钮保留空间。构建后运行 `node qa/ipad.mjs`，按 5 种视口检查开合前后及动画中的正文坐标与宽度。
