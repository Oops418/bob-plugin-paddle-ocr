<br />
<h1>
<p align="center">
  <img src="./src/assets/banner.png" alt="Paddle OCR Banner" width="700">
  <br>Paddle OCR for Bob
</p>
</h1>

<p align="center">
  <a href="https://bobtranslate.com/"><img src="https://img.shields.io/badge/Bob-Website-brightgreen?logo=Safari" alt="Bob Website" /></a>
  <a href="https://github.com/Oops418/bob-plugin-paddle-ocr/releases"><img src="https://img.shields.io/badge/Release-bobplugin-blue" alt="Release" /></a>
  <a href="https://aistudio.baidu.com/paddleocr"><img src="https://img.shields.io/badge/PaddleOCR-AIStudio-orange" alt="PaddleOCR AI Studio" /></a>
</p>

<p align="center">
  PaddleOCR: The Ultimate Document Solution
  <br />
  Support multilingual recognition, efficiently and accurately parse document content.
</p>

<p align="center">
  <a href="#about">English</a> |
  <a href="#中文">中文</a>
</p>

<p align="center">
  <a href="#about">About</a> •
  <a href="#usage">Usage</a> •
  <a href="#attention">Attention</a> •
  <a href="#build">Build</a>
</p>

## About

Bob is a macOS translation and OCR app. This plugin connects Bob OCR to PaddleOCR on PaddleOCR AI Studio, so you can parse document screenshots with PaddleOCR directly from Bob.

The default model is `PaddleOCR-VL-1.5`, a multilingual document parsing model.

## Usage

1. Go to [PaddleOCR on AI Studio](https://aistudio.baidu.com/paddleocr).
2. Register and log in to your account.
3. Click the API button on the main page.
4. Find your API key.
5. Open Bob's plugin settings panel and set the API key in the `token` field.
6. Keep the default `PaddleOCR-VL-1.5` model or set another supported model.
7. Enjoy the experience.

## Attention

1. Each account has `20000` free parsed pages credit per day.
2. The default model is `PaddleOCR-VL-1.5`.
3. Model performance and implementation details are available in [PaddleOCR-VL: Boosting Multilingual Document Parsing via a 0.9B Ultra-Compact Vision-Language Model](https://arxiv.org/abs/2510.14528).

## Installation

1. Install [Bob](https://bobtranslate.com/).
2. Download the latest `.bobplugin` file from [Releases](https://github.com/Oops418/bob-plugin-paddle-ocr/releases).
3. Double-click the `.bobplugin` file to install it.
4. Configure your PaddleOCR API token in Bob's plugin settings panel.

## Build

1. Install [Deno](https://deno.com).
2. Run:

```sh
deno task build
```

The packaged plugin will be generated in the project root as `bob-plugin-paddle-ocr@<version>.bobplugin`.

---

<a id="中文"></a>

# Paddle OCR for Bob

<p align="center">
  <a href="#about">English</a> |
  <a href="#中文">中文</a>
</p>

## 关于

Bob 是一款 macOS 平台的翻译与 OCR 软件。
本插件将 Bob OCR 接入飞桨平台 PaddleOCR，可以直接在 Bob 中解析截图。

PaddleOCR 支持多语言识别，公式识别，高效、准确地解析文档内容。

默认模型为 `PaddleOCR-VL-1.5`。

## 使用方法

1. 访问 [PaddleOCR AI Studio](https://aistudio.baidu.com/paddleocr)。
2. 注册并登录账号。
3. 点击主页上的 API 按钮。
4. 找到你自己的 API Key。
5. 打开 Bob 插件设置面板，将 API Key 填入 `token` 字段。
6. 保持默认 `PaddleOCR-VL-1.5` 模型，或填写其他支持的模型名称。
7. 开始使用。

## 注意事项

1. 每个账号每天有 `20000` 页免费解析额度。
2. 默认模型是 `PaddleOCR-VL-1.5`。
3. 模型性能和更多细节请参考：[PaddleOCR-VL: Boosting Multilingual Document Parsing via a 0.9B Ultra-Compact Vision-Language Model](https://arxiv.org/abs/2510.14528)。

## 安装

1. 安装 [Bob](https://bobtranslate.com/)。
2. 从 [Releases](https://github.com/Oops418/bob-plugin-paddle-ocr/releases) 下载最新的 `.bobplugin` 文件。
3. 双击 `.bobplugin` 文件安装。
4. 在 Bob 插件设置面板中配置 PaddleOCR API Token。

## 编译打包

1. 安装 [Deno](https://deno.com)。
2. 执行：

```sh
deno task build
```

打包后的插件会生成在项目根目录，文件名为 `bob-plugin-paddle-ocr@<version>.bobplugin`。
