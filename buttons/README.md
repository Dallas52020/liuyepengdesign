# 作品集网站 GlassButton 接入

基于 Dallas52020/liuyepengdesign 的 91aa8f7b532b9d3cf68d3e1acc0461fe7bd935eb 制作。此包包含变更文件和构建源码，不含完整网站图片与未变更的脚本。合入时请与该基线比较。

## 构建

在 buttons 目录执行 npm ci 和 npm run build，生成 ../js/glass-buttons.js。构建产物已附，静态部署无需在浏览器安装依赖。官方源文件来自 https://liquidglass.onemorethink.dev/r/button.json ，保留原版及 MIT 许可。UI SDK 依赖锁在 0.1.0-beta.13。

## 结构与范围

adapter.tsx 使用 GlassButton 的 asChild 和 React Portal，保留原生按钮、链接、summary 的事件与焦点。实例共用原版引擎，轮盘主按钮保留位置拖动。按钮调试使用独立存储 lpf.dev.button.v2，控制着色量、拖动跟随和图标样式。浮窗参数仍使用 lpf.dev.surface.v1。旧按钮预设没有删除，不自动套用。

nav-glass.js、settings-glass.js 中的按钮改为原生宿主。面板、导航容器、选项、标签、开关与图集缩略图不属于本次动作按钮迁移。以后重新生成旧组件包时，需保留原生宿主和已移除的旧按钮预览入口，以免两套交互叠加。

## 检查

在支持 WebGL2 的浏览器检查按钮出现 data-glass-ready，按住左右箭头向外拖动后在按钮外松开不应翻页。测试搜索、设置、导航折叠、键盘操作和轮盘，关闭 WebGL2 时检查原生按钮仍可使用。
