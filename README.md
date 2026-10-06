# 无脑识谱

微信小程序识谱小游戏。

首版聚焦快速识谱：
- 内置结构化题库
- 五个基础章节
- 基础自然音
- 单音、叠置双音、高低音混合单音
- 随机练习、即时判题、错题本

技术口径：
- 题目统一使用 `notes[]`
- 选项统一使用 `options[].notes[]`
- 章节使用 `noteCount`
- 不把单音、双音写死成两套业务流程
- 三音、四音后续复用同一模型，不提前做首版视觉页面

首版不做：
- 上传乐谱识别
- CloudBase 轻后端
- Python 乐谱识别服务
- 乐理手札内容
- 纳音闭环
- 三音、四音题库与专用视觉页面

## 乐理手札与客服

首页“乐理手札”进入独立页面，正文暂未接入。右下角客服按钮展开联系方式；首页其余入口保持不变。

配置位于 `miniprogram/config/customer-service.js`：

- `personalWechatId`：作者同意公开的微信号；只有用户点击“复制微信号”时才写入剪贴板，空值时此项显示暂未开放。
- `customerServiceReady`：正式小程序的客服准备状态，当前为 `false`。在微信公众平台为正式小程序绑定客服人员后，改为 `true`，即可启用原生 `open-type="contact"` 按钮。

官方客服接通步骤：在 `project.config.json` 使用本人正式小程序 AppID；按[官方客服指南](https://developers.weixin.qq.com/miniprogram/introduction/custom.html)绑定客服人员，并用微信“客服小助手”登录接待。使用官方客服工具接待无需自建聊天后端。发布前用用户手机发送咨询，再由客服端接收并回复，确认完整会话可用；本地单元测试不能代替这一步。

当前按个人主体准备。服务类目须与实际功能一致，“工具—信息查询”能否覆盖识谱练习需要在正式账号后台核实；后续加入静态乐理内容时，另核对个人主体“教育服务—教育信息展示”的适用范围。客服与加好友均为自愿联系，不作为阅读或练习的条件。依据：[官方服务类目表](https://developers.weixin.qq.com/miniprogram/product/material/)、[运营规范 3.4、5.15、5.29、13.5](https://developers.weixin.qq.com/miniprogram/product/)。

后续 PDF 使用独立阅读器时，用户关闭文档回到手札页后联系。PDF 正文不随本次代码包发布。

运行 `npm test` 可验证导航、联系方式交互以及原有练习功能。
