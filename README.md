# 无脑识谱

微信小程序识谱小游戏。

当前功能：
- 内置结构化题库
- 五个基础章节
- 基础自然音
- 单音、叠置双音、高低音混合单音
- 随机练习、即时判题、错题本
- 乐理手札 v4：28 页图文、7 段节奏示范及自愿联系作者

当前作答为唱名四选一；音名和键盘属于已确认、待实施更新。产品状态见[总方案](docs/product/总方案.md)，执行规格见[刷题作答方式更新方案](docs/handoffs/刷题作答方式更新方案.md)。协作约束见 [AGENTS.md](AGENTS.md)。

技术口径：
- 题目统一使用 `notes[]`
- 选项统一使用 `options[].notes[]`
- 章节使用 `noteCount`
- 不把单音、双音写死成两套业务流程
- 三音、四音后续复用同一模型，不提前做首版视觉页面

当前范围之外：
- 上传乐谱识别
- CloudBase 轻后端
- Python 乐谱识别服务
- 纳音闭环
- 三音、四音题库与专用视觉页面

## 乐理手札与客服

首页“乐理手札”进入目录，支持正文阅读、翻页、图片放大及节奏示范；目录右下角客服按钮展开联系方式。内容与资源维护见[手札 v4 交接](docs/handoffs/乐理手札-v4-交接.md)。

配置位于 `miniprogram/config/customer-service.js`：

- `personalWechatId`：作者同意公开的微信号；只有用户点击“复制微信号”时才写入剪贴板，空值时此项显示暂未开放。
- `customerServiceReady`：控制原生 `open-type="contact"` 入口，实际取值以配置文件为准；配置启用不代表正式客服收发已经通过验证。

官方客服接通步骤：在 `project.config.json` 使用本人正式小程序 AppID；按[官方客服指南](https://developers.weixin.qq.com/miniprogram/introduction/custom.html)绑定客服人员，并用微信“客服小助手”登录接待。使用官方客服工具接待无需自建聊天后端。发布前用用户手机发送咨询，再由客服端接收并回复，确认完整会话可用；本地单元测试不能代替这一步。

服务类目须与实际识谱练习和已接入手札内容一致，在正式账号后台核实，不以修改文案替代。客服与加好友均为自愿联系，不作为阅读或练习的条件。发布验证边界见[总方案](docs/product/总方案.md)。

小程序使用分包中的正文图片与 WAV 阅读、播放，不依赖 PDF 阅读器。

运行 `npm test` 可验证导航、联系方式交互以及原有练习功能。

## 微信分享、复制链接与收藏

首页、章节列表、手札目录及全部阅读分包接入右上角菜单的好友分享、朋友圈分享、原生复制链接和收藏。公共逻辑在 `miniprogram/core/page-sharing.js`；手札的四种入口都读取当前页码，同一分包内翻页后也会打开正在阅读的页。

错题本、练习和两种结算页涉及本地数据，好友分享直接进入章节列表；复制链接和收藏使用明确的 `entry=share` 参数，再打开时也进入章节列表。它们用于保存或分享练习入口，不恢复本轮成绩、不传递本机错题。这些页面不启用朋友圈；朋友圈单页模式不支持跳转，应从首页或章节列表分享。

使用微信原生 `wx.onCopyUrl` 自定义复制链接参数，未接入服务器端 URL Link 接口，也不主动写入剪贴板。收藏通过 `onAddToFavorites` 设置标题和参数，由用户点击微信菜单完成。`showShareMenu` 仅传入官方支持的 `shareAppMessage`、`shareTimeline`，不传入 `copyUrl` 或 `favorite`。复制监听随页面显示注册、隐藏和卸载解除。朋友圈单页模式（场景 1154）只展示页面内容，不调用分享菜单接口。

发布前用正式 AppID 的体验版在真机验证：

1. 首页右上角菜单可转发给朋友、分享到朋友圈、复制链接和收藏；分别重新打开，确认进入首页。
2. 手札从第 8 页翻到第 11 页，分别分享、复制和收藏，重新打开都应显示第 11 页；再从第 11 页进入第 12 页验证跨分包打开。
3. 阅读页返回目录、再回首页，复制链接后分别进入对应页面，确认没有残留手札页码。
4. 在另一台手机打开错题本、练习或结算页发出的好友分享和复制链接，应进入章节列表；收藏这些页面后退出小程序再打开，也应进入章节列表。朋友圈单页预览应正常展示内容，完整练习使用微信提供的“前往小程序”入口。

本地测试覆盖回调、打开参数和监听生命周期，微信菜单是否可用及分享送达仍需真机确认。现网需在开发者工具重新上传、提交审核并发布后才会更新。

接口依据：[分享菜单](https://developers.weixin.qq.com/miniprogram/dev/api/share/wx.showShareMenu.html)、[复制链接](https://developers.weixin.qq.com/miniprogram/dev/api/share/wx.onCopyUrl.html)、[Page 分享与收藏回调](https://developers.weixin.qq.com/miniprogram/dev/reference/api/Page.html)、[朋友圈单页模式](https://developers.weixin.qq.com/miniprogram/dev/framework/open-ability/share-timeline.html)。
