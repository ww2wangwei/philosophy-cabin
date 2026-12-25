# 哲学小屋 · Philosophy Cabin

> 留一点时间，给思想。

一间随身的哲学书房。以 25 位哲学家和文学家的思想为基础，在手机上阅读、对谈、让哲人同台辩论，并从不同角度思考生活中的难题。

[![Android](https://img.shields.io/badge/Android-7.0%2B-293D34)](https://github.com/ww2wangwei/philosophy-cabin/releases)
[![Version](https://img.shields.io/badge/version-1.4-9C3E32)](https://github.com/ww2wangwei/philosophy-cabin/releases/tag/v1.4)

## 下载

进入 **[Releases](https://github.com/ww2wangwei/philosophy-cabin/releases)** 下载 Android APK。本项目为独立安装版，内置网页和资源，无需在电脑上启动服务。当前安装包是测试签名构建，不是 Google Play 商店版。

<p align="center">
  <img src="docs/screenshots/home.png" width="30%" alt="哲学小屋首页">
  <img src="docs/screenshots/gallery.png" width="30%" alt="哲人长廊">
  <img src="docs/screenshots/philosopher.png" width="30%" alt="哲人档案">
</p>

## 功能

- **今日一念**：每日哲学语录、哲人推荐、进入对话。
- **哲人长廊**：25 位思想者、古典油画风艺术肖像、搜索、分类、画廊／紧凑列表。
- **哲人档案**：生平、思想、事件时间线、核心概念、收藏、笔记。
- **哲人对话**：自主配置 OpenAI 兼容 HTTPS 模型接口，保存本地历史、朗读、语音输入。
- **哲人同台**：邀请 2–3 位不同思想者，先立论，再回应彼此。
- **生活求解**：用不同哲学视角分析现实困境。
- **我的小屋**：收藏、语录、笔记、知识卡、分享图与 JSON 备份。
- **离线中文语音**：Vosk 普通话转写，不将语音上传；Android 系统本地中文朗读分段合成后播放。

## 使用

安装后进入右上角的模型设置，选择模型服务，自行输入 API Key、HTTPS Base URL 和模型名。支持 MiniMax、DeepSeek、OpenAI 等兼容端点，具体模型和服务能力以提供商为准。没有配置模型时，仍可离线阅读内置哲人资料。模型回答是 AI 对哲学思路的演绎，不是历史人物真实发言，也不应当作专业的法律、医疗或心理诊断意见。

首次使用麦克风需要授予麦克风权限。开始录音后再点击停止，识别的文字会进入输入框，需要用户主动发送。模型设置、笔记等不会预置在下载包中。

## 从源码构建

技术栈：Next.js 14、React 18、Tailwind CSS、Capacitor 8、Android Java、Vosk Android。

需要 Node.js（建议 22 或兼容当前 Capacitor 的版本）、Python 3、JDK 21、Android SDK 36 及相应构建工具。

```bash
git clone https://github.com/ww2wangwei/philosophy-cabin.git
cd philosophy-cabin
npm ci
python scripts/prepare_voice.py
python scripts/generate_ambience.py
npm run typecheck
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

Windows PowerShell 最后一步使用 `.\gradlew.bat assembleDebug`。首次构建需联网下载 Node、Gradle、Android 依赖和经 SHA-256 校验的离线语音模型。模型及 AAR 依赖由脚本获取，不重复存入 Git 历史。APK 位于 `android/app/build/outputs/apk/debug/`。

## 隐私与素材

- API Key 经 Android Keystore 加密保存；仅在主动请求 AI 时发给所设服务，未内置任何真实凭据。
- 本地收藏、对话历史、笔记和备份不随源码发布。离线识别不上传录音。
- 肖像为新创作的 AI 艺术演绎，不是历史照片。
- 公开版本的背景环境音采用原创程序化音效与明确 CC0 的现有爵士录音，详见 [素材声明](public/ambient/CREDITS.md)。语音模型及依赖见 [第三方许可](android/app/src/main/assets/voice-notices/NOTICE.txt)。
- 源码公开供查看；项目自身未另行授予开源许可证，第三方组件按各自许可证使用。

## 实机验证

在真我 GT5 Pro 上验证过 V1.4 安装、内置页面导航、25 位肖像离线解码、画廊切换、搜索、对话输入布局与模型配置保留。V1.3 离线识别已使用合成普通话测试文本验证，朗读生成非静音 WAV 且完成播放；真实说话识别效果依赖口音和环境。
