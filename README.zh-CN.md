<div align="center">

# Thin-Film Studio · 薄膜光学实验台

**叠上纳米薄膜，倾斜光束，看光如何回以颜色。**

一个完全在浏览器里运行、零运行时依赖的交互式薄膜光学实验台。

[![在线演示](https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E6%BC%94%E7%A4%BA-liuyi--07.github.io-10130F?style=flat-square)](https://liuyi-07.github.io/thin-film-studio/)
[![CI](https://github.com/liuyi-07/thin-film-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/liuyi-07/thin-film-studio/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-F0441B?style=flat-square)](LICENSE)
[![Runtime dependencies: 0](https://img.shields.io/badge/runtime%20dependencies-0-10130F?style=flat-square)](#快速开始)

[English README](README.md)

<img src="docs/screenshots/hero.png" alt="Thin-Film Studio 桌面端中文界面" width="900">

</div>

---

## 这是什么？

Thin-Film Studio 是一个给多层光学镀膜用的浏览器实验台。你可以叠上最多 12 层真实材料，键入或拖动它们的厚度，把入射角从 0° 倾到 85°，并在自然光、s 偏振与 p 偏振之间切换。你看到的每一样东西——反射色、R / T / A 三个数字、光谱曲线、厚度↔颜色色带——都由一个相干的 2×2 传输矩阵求解器当场算出。

它只想把一件事做好：**告诉我这摞膜看起来是什么颜色，以及为什么。** 不用安装、不用登录、没有追踪、页面打开后不发出任何网络请求。只有物理、字体排版，以及一个几乎触手可及的颜色。

| | |
| --- | --- |
| ![金镜实验台](docs/screenshots/bench-gold.png) | ![导出的分享图卡](docs/screenshots/share-card.png) |
| *六个入门样品；图中是硅上 5 nm Cr / 80 nm Au 镜，20° 入射。* | *任何状态都可以导出为 1600×1000 的 PNG 分享图卡。* |

<p align="center">
  <img src="docs/screenshots/mobile-hero.png" alt="移动端首页" width="250">
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-bench.png" alt="移动端实验台" width="250">
</p>

## 功能

- **真实材料，不是占位符。** 可见光波段 16 组数据：TiO₂、HfO₂、ZrO₂、Ta₂O₅、Si₃N₄、Al₂O₃、SiO₂、MgF₂、Si、Ag、Au、Al、Cr、Cu、Ti 与 20 °C 的水，复折射率 `N = n + ik`，380–780 nm、每 5 nm 一个点，共 81 个波长。
- **斜入射与两种偏振。** 0–85°，支持 s（TE）、p（TM）与自然光。吸收薄膜与吸收衬底全程按复介质求解。
- **相干传输矩阵求解器。** 多重反射、干涉条纹、Fabry–Pérot 共振、金属吸收与布拉格反射镜都出自同一个 2×2 特征矩阵——约 200 行不依赖任何库的 JavaScript。
- **看得懂的颜色。** 反射光谱与 CIE 1931 2° 色匹配函数及 D65 光源积分，再转换为 sRGB。对超出色域的颜色做等亮度去饱和映射，而不是粗暴地截断通道；发生映射时界面会告诉你被去饱和了多少。
- **厚度 → 颜色色带。** 每一层都有一条由 161 个厚度采样算出的色带。点击或拖动即可连续调节该层厚度，色块、指标与光谱实时联动。完全支持键盘（←/→ ±1 nm，Shift ±10 nm，PageUp/PageDown，Home/End）。
- **光谱图。** 380–780 nm 的 R、T、A，81 个采样点；鼠标掠过时十字线精确读出该波长的三个数值，并用 `aria-label` 给出文字摘要。
- **六个入门样品。** 硅片、肥皂膜、MgF₂ 减反射膜、四对 TiO₂/SiO₂ 布拉格镜、Cr/Au 金镜、玻璃上的二氧化钛。每个预设都只是一个普通状态，可以随意修改。
- **把你的膜系分享出去。** 复制一行短永久链接（`#l=sio2:300,tio2:56,si&a=20&p=u`），把光谱导出为 CSV（81 行，R+T+A=1），或保存一张 1600×1000 的 PNG 分享卡。
- **中英双语、响应式。** 英文与简体中文；从 320 px 宽的手机到宽屏桌面都做了检查；遵循 `prefers-reduced-motion`。
- **零运行时依赖、零构建。** 原生 ES 模块、一份样式表、自托管字体，生成好的数据直接提交在仓库里。

### 预设一览

表中的平均 R 与 T 是 380–780 nm 共 81 个波长的等权算术平均（不是按视见函数加权），取各自预设的入射角与偏振。

| 样品 | 膜系（从入射侧数起） | 平均 R / T |
| --- | --- | --- |
| 硅片 | 300 nm SiO₂ → Si | 24.8% / 73.6% |
| 肥皂膜 | 320 nm H₂O → 空气 | 3.9% / 96.1% |
| 减反射膜 | 98 nm MgF₂ → Si | 16.0% / 83.8% |
| 布拉格镜 | 4 × (56 nm TiO₂ / 94 nm SiO₂) → SiO₂ | 56.2% / 42.5% |
| 金镜 | 5 nm Cr / 80 nm Au → Si | 58.7% / 0.7% |
| 玻璃上的二氧化钛 | 120 nm TiO₂ → SiO₂ | 18.7% / 81.2% |

## 快速开始

只需要 Node.js ≥ 20（仅用于自带的微型预览服务器），不需要安装任何依赖。

```bash
git clone https://github.com/liuyi-07/thin-film-studio.git
cd thin-film-studio
npm start
# → Thin-Film Studio → http://127.0.0.1:4173
```

任何静态文件服务器都可以，例如 `python -m http.server 4173`。打开它给出的地址即可；`file://` 不行，因为浏览器不允许从本地文件加载 ES 模块。

```bash
npm test            # 26 个单元测试：求解器、颜色、光学、状态、参考数据
```

### 使用方法

1. **搭建膜系。** 选择材料与 0–2000 nm 的厚度（精度 0.1 nm）。新膜层加在最上面；点 × 删除。列表中越靠前的材料离光源越近。
2. **调整光束。** 拖动入射角滑杆或用方向键；在自然光（s 与 p 光强的平均）、s（TE）、p（TM）之间切换。
3. **读观测结果。** 色块显示算出的反射色；R、T、A 是等权光谱平均；色块下方的说明会解释何时做了色域映射。
4. **用色带调厚度。** 色带的量程随所选膜层自适应（约为该层 550 nm 附近半波光学厚度的两倍）。拖动标记，或聚焦后用键盘微调。
5. **带走结果。** 复制链接、导出 CSV、保存 PNG。URL 中的 hash 实时更新，直接复制地址栏也可以。

导出的 CSV 与 PNG 文件名形如 `thin-film-studio-DCB7A9-20deg.png`，包含颜色、角度与文件类型。

## 原理

### 1. 相干传输矩阵

所有光学常数都以复折射率 `N = n + ik` 进入计算。在入射介质（空气，`n₀ = 1`）中，入射角为 `θ` 时守恒的面内分量为 `α = n₀ sin θ`。每个介质有法向波矢分量与光学导纳；平方根分支取 `Re q ≥ 0`、`Im q ≥ 0`（有耗介质中场的幅度衰减）：

```
q = sqrt(N² − α²)            η_s = q            η_p = N² / q
δ = 2π d q / λ               (d = 膜厚，λ = 真空波长)

M_j = [  cos δ      −i sin δ / η_j ]
      [ −i η_j sin δ     cos δ     ]

M = M_1 · M_2 · … · M_N       B = M₀₀ + M₀₁ η_exit       C = M₁₀ + M₁₁ η_exit
```

对 s 偏振 `η₀ = n₀ cos θ`，对 p 偏振 `η₀ = n₀² / (n₀ cos θ)`。复振幅反射系数与各功率量为

```
r = (η₀ B − C) / (η₀ B + C)          R = |r|²
T = 4 η₀ Re(η_exit) / |η₀ B + C|²    A = 1 − R − T
```

`T` 是进入半无限出射介质的能流；衬底有吸收时也包含衬底吸收的功率，这与 Byrnes 的 `tmm` Python 包约定一致。因此 `A` 表示各膜层内部的吸收。自然光下对 s、p 两种偏振的 R 与 T 分别取算术平均。所有量都用物理区间截断，防止浮点噪声越界。

`−i sin δ` 的符号是最容易弄错的地方：它必须与代码为 `N = n + ik` 采用的 `e^{−iωt}` 约定一致。把两种约定混在一起，正入射下无损介质的反射率几乎不变，却会让有耗金属层彻底算错。测试套件会抓住这个问题。

### 2. 从光谱到颜色

1. 在 81 点网格上计算反射辐亮度 `R(λ) · D65(λ)`。
2. 与 CIE 1931 2° 色匹配函数积分，得到 CIE XYZ（完美镜面归一化为白色，Y = 100）。
3. 用 IEC 61966-2-1 矩阵把 XYZ 变换到线性 sRGB。
4. 若有通道落在线性 [0, 1] 之外，就把颜色沿着指向自身亮度 `Y = 0.2126 R + 0.7152 G + 0.0722 B` 的方向移动，直到抵达 sRGB 立方体边界（等亮度去饱和），而不是直接截断通道。色域内的颜色原样通过；界面会显示是否做了映射以及去饱和的百分比。
5. 施加 sRGB 传递函数、量化为 8 位，输出 `#RRGGBB`。

结果是镜面反射在 sRGB 显示器上的确定性感知渲染，适合比较膜系，但并不是某片真实薄膜或某块屏幕的实测颜色。

### 3. 验证

- **独立参考：** 运行时求解器与 Steven Byrnes 的 Python [`tmm`](https://github.com/sbyrnes321/tmm) 包（BSD-3-Clause）对比了 **51 个随机案例**——0–2 层吸收/介质膜、任意出射介质、0–80° 入射、s 与 p 偏振、覆盖整个网格的波长。参考 JSON 已提交在仓库中；`pip install tmm` 后运行 `python scripts/make_reference.py` 可以重新生成。最大绝对偏差低于 **1 × 10⁻¹³**。
- **`npm test` 中的解析校验：** 任意角度下单介质界面的 Fresnel 反射、p 偏振在 Brewster 角的反射归零、无损时 R + T = 1、吸收衬底的功率计数、自然光等于 s/p 平均、光谱求解器等于逐波长求解器、厚度扫描与实时色块一致。
- **颜色测试：** 完美镜面映射为白色；理想的 1/3 透射红滤镜映射为红色；色域映射保持 Y 不变且结果留在单位立方体内；色块上的黑白文字至少满足 WCAG AA 对比度。
- **状态测试：** URL hash 往返、越界截断与非法输入拒绝、12 层上限、缺失状态回退到默认。
- **CI：** 每次 push 与 pull request 都会由 GitHub Actions 运行完整测试（`.github/workflows/ci.yml`）。

## 精度与边界

**在它假设成立的范围内，模型是精确的；而它假设了不少东西。**

- 出射介质与入射介质都是半无限的；膜层平坦、均匀、各向同性、非磁性、两面平行。
- 光是相干平面波。粗糙度、互扩散、厚度梯度、孔隙、散射、荧光与热漂移均未建模；同一种“材料”的真实薄膜会随沉积方法、密度、化学计量、氧化与温度而不同。
- 光学常数来自针对特定薄膜的文献测量（见 [docs/SOURCES.md](docs/SOURCES.md)）；插值到 5 nm 网格、保留 4 位小数，无法刻画网格点之间的尖锐共振。
- 波长只覆盖 380–780 nm；紫外、红外的行为以及透射光的颜色都不在范围内。
- 单层厚度限制为 0–2000 nm，最多 12 层；入射角 0–85°；入射介质固定为空气（`n = 1.000`）。
- 色块与分享卡中的颜色是等权光谱采样的 sRGB 渲染，不是分光光度测量，也不能代替经过校准的显示链路。
- PNG 分享卡无论界面语言如何都使用英文标签，方便跨社区传播。

如果你需要椭圆偏振级别的分析、渐变层或上千个波长，请使用 `tmm`、OpenFilters 或 Lumerical 这类专门求解器；这个项目想做的是它前面那块快速、看得见的实验台。

## 目录结构

```
index.html            语义化页面：标题区、实验台、样品、方法、页脚
styles.css            一份样式表；设计变量、组件、响应式规则
src/
  app.js              UI 状态绑定、渲染、事件、导出、剪贴板
  tmm.js              复数辅助函数 + 2×2 传输矩阵求解器
  optics.js           材料查表、R/T/A 光谱、厚度扫描、颜色
  color.js            CIE XYZ ↔ sRGB、色域映射、hex、色块文字对比度
  catalog.js          材料的中英文名称与分类元数据
  presets.js          六个现成膜系
  state.js            数值范围、克隆、URL-hash 编解码
  charts.js           内联 SVG 光谱图：指针十字线与 aria-label 摘要
  sharecard.js        1600×1000 画布分享卡
  i18n.js             英文 / 简体中文文案与格式化
  data/materials.js   生成：16 种材料 × 81 个波长（n、k）
  data/observers.js   生成：5 nm 间隔的 CIE 1931 2° 色匹配函数与 D65
assets/fonts/         自托管的 Bricolage Grotesque、Instrument Sans、IBM Plex Mono（附 OFL 文本）
scripts/
  serve.mjs           零依赖本地预览服务器
  build_materials.py  从 refractiveindex.info（CC0-1.0）重建 materials.js
  build_cmf.py        从 CIE 官方 CSV 重建 observers.js
  make_reference.py   用 Python `tmm` 重建 tests/fixtures/tmm_reference.json
tests/                node:test 测试套件 + 已提交的参考数据
docs/SOURCES.md       每份材料的文献、DOI 与数据跨度
docs/screenshots/     本 README 使用的截图
.github/workflows/    ci.yml（测试）与 pages.yml（GitHub Pages 部署）
```

### URL 状态

```
#l=<材料>:<厚度nm>,<材料>:<厚度nm>,<衬底>&a=<入射角>&p=<u|s|p>
#l=sio2:300,tio2:56,si&a=20&p=u
```

只有膜层带冒号；最后一个不带冒号的材料是衬底。缺失或无法解析的参数回退到默认值，数字越界会被截断，未知材料或超过上限的多余膜层会让链接失效，而任何畸形 hash 都不会让页面报错。hash 通过 `history.replaceState` 写入，所以连续调节不会塞满后退历史。

### 重新生成数据

生成好的文件都已提交；只想使用或修改站点的人不需要运行下面任何一步。

```bash
python scripts/build_cmf.py                       # CIE 1931 2° 与 D65（官方 CSV）
GITHUB_TOKEN=… python scripts/build_materials.py   # refractiveindex.info 数据（走 API；离线可用 --cache DIR）
python -m pip install tmm && python scripts/make_reference.py
npm test
```

重建脚本需要 Python ≥ 3.10（只用标准库；参考数据生成额外需要 `tmm`）。`docs/SOURCES.md` 由 `build_materials.py` 随数据一并写出。

### 部署

页面是完全静态的。推送到 `main` 就会触发 `.github/workflows/pages.yml`，把仓库根目录作为 Pages 制品上传并部署。没有构建步骤、没有密钥、没有服务器。

## 参与贡献

欢迎提 Issue 和 Pull Request——尤其是新的样品预设、有可靠出处的追加材料、无障碍改进以及独立验证。动手前请先看 [CONTRIBUTING.md](CONTRIBUTING.md)。简单说：运行时保持零依赖；每一处物理或状态的改动都补一个测试；动数据时必须给出 DOI。

## 数据、致谢与许可

- 代码与文档：[MIT](LICENSE)。
- 光学常数：[refractiveindex.info 数据库](https://github.com/polyanskiy/refractiveindex.info-database)，CC0-1.0。逐材料的引用、DOI 与数据跨度见 [docs/SOURCES.md](docs/SOURCES.md)。
- 色匹配函数与 D65：CIE 官方数据集（[CIE 1931 2° CMF](https://www.cie.co.at/datatable/cie-1931-colour-matching-functions-2-degree-observer)、[CIE D65](https://www.cie.co.at/datatable/cie-standard-illuminant-d65)）。
- 字体：[Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque)、[Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans)、[IBM Plex Mono](https://fonts.google.com/specimen/IBM+Plex+Mono)，SIL Open Font License 1.1（许可文本在 `assets/fonts/`）。
- 独立验证：Steven Byrnes 的 [`tmm`](https://github.com/sbyrnes321/tmm)（BSD-3-Clause）。
- J. A. Macleod《Thin-Film Optical Filters》：此处使用的特征矩阵表述。

如果这个小实验台帮你看懂了肥皂泡为什么是彩色的，欢迎点一颗 Star。⭐
