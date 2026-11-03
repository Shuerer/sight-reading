const contact = require('../../config/customer-service');
const { pages, sections } = require('../../notebook/content');
const { routes } = require('../../core/routes');
const { withSharing, allowPageNavigation } = require('../../core/page-sharing');

Page(withSharing({
  data: {
    pageCount: pages.length,
    sections: sections.map((section) => ({ ...section,
      pages: pages.filter((page) => page.number >= section.first && page.number <= section.last)
    })),
    contactPanelOpen: false,
    customerServiceReady: contact.customerServiceReady,
    personalWechatId: contact.personalWechatId
  },

  openPage(event) {
    const page = pages.find((item) => item.number === Number(event.currentTarget.dataset.page));
    if (!page) return;
    if (!allowPageNavigation()) return;
    wx.navigateTo({ url: page.route,
      fail: () => wx.showToast({ title: '页面打开失败，请重试', icon: 'none' }) });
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
}, () => ({ title: '无脑识谱 · 乐理手札', path: routes.theoryNotebook, query: '' })));
