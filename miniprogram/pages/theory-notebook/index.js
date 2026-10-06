const contact = require('../../config/customer-service');

Page({
  data: {
    contactPanelOpen: false,
    customerServiceReady: contact.customerServiceReady,
    personalWechatId: contact.personalWechatId
  },

  openContactPanel() {
    this.setData({ contactPanelOpen: true });
  },

  closeContactPanel() {
    this.setData({ contactPanelOpen: false });
  },

  preventBackgroundScroll() {},

  copyWechatId() {
    const wechatId = this.data.personalWechatId;
    if (!wechatId) {
      throw new Error('Personal WeChat ID has not been configured');
    }

    wx.setClipboardData({
      data: wechatId,
      success() {
        wx.showToast({ title: '微信号已复制', icon: 'success' });
      },
      fail() {
        wx.showToast({ title: '复制失败，请重试', icon: 'none' });
      }
    });
  }
});
