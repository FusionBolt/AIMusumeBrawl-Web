# AI 娘大乱斗 / LINK RUSH

独立离线平台格斗游戏。此仓库收录已验证的 v4.2：8 名 AI 娘各有原版比例、Q 版两个可选形态，共 16 个可选席位，最多四人同场（含电脑角色）。这是私人试玩项目，不是任天堂官方作品。

## 实机截图

**四人混战：** Kimi、Grok·Q、Claude 与千问·Q 在云港升降枢纽争夺无敌星。

![AI 娘大乱斗实机：云港升降枢纽四人混战](docs/screenshots/battle.jpg)

**选角：** 原比例和 Q 版可独立选择，场地也在这里切换。

![AI 娘大乱斗选角：原比例 Kimi 与 Q 版 Grok](docs/screenshots/selection.jpg)

## 试玩

从 GitHub 下载整个仓库，解压后双击 [离线 HTML](dist/AI-Musume-Brawl-Arenas-v4.2.html)。无需联网或安装依赖。六张地图、蹲姿轻击、滑动／升降平台和喷火机关均已接入；场地机关可关闭。P1 按住 S 后按 J 出蹲拳，P2 按住 ↓ 后按逗号或小键盘 1。游戏内「招式与操作」有完整键位。

- [六张地图与 v4.2 验收](docs/ARENAS-v4.2.txt)
- [原版比例 / Q 版动作对照](docs/action-comparisons/README.md)
- [浏览器实测记录](qa/arena-real-browser-qa.json)

## 源码与构建

- `source/index.template.html`：游戏页面；`source/css/`：样式。
- `source/js/`：规则、渲染、操作、道具与动画运行逻辑。
- `source/packs/`：游戏实际使用的嵌入图集和素材。
- `dist/`：双击可玩的离线成品。
- 使用 Python 3 执行 `python3 tools/build.py` 构建，或 `python3 tools/build.py --check` 检查复现。没有构建依赖。

仓库不含未授权的外部参考图、原始工作缓存或其它游戏项目。游戏里的召唤效果不等于已接入原作生物立绘。
