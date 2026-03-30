"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = {
  data() {
    return {
      memberInfo: null,
      stats: {
        coupons: 0,
        balance: 0,
        points: 0
      }
    };
  },
  onShow() {
    try {
      const info = common_vendor.index.getStorageSync("memberInfo");
      if (info) {
        this.memberInfo = info;
      }
    } catch (e) {
      common_vendor.index.__f__("error", "at pages/member/profile.vue:65", e);
    }
  },
  computed: {
    memberDisplayName() {
      if (!this.memberInfo || !this.memberInfo.phone) {
        return "神秘顾客";
      }
      const phone = this.memberInfo.phone;
      if (phone.length === 11) {
        return phone.substr(0, 3) + "****" + phone.substr(7);
      }
      return this.memberInfo.name || this.memberInfo.phone;
    }
  },
  methods: {
    goOrders() {
      common_vendor.index.navigateTo({ url: "/pages/order/list" });
    },
    goCasualReserve() {
      common_vendor.index.navigateTo({ url: "/pages/reserve/casual-list" });
    },
    goBanquetReserve() {
      common_vendor.index.navigateTo({ url: "/pages/reserve/banquet-list" });
    },
    logout() {
      common_vendor.index.removeStorageSync("memberInfo");
      this.memberInfo = null;
      common_vendor.index.showToast({ title: "已退出", icon: "none" });
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return {
    a: common_vendor.t($options.memberDisplayName),
    b: common_vendor.t($data.stats.coupons),
    c: common_vendor.t($data.stats.balance),
    d: common_vendor.t($data.stats.points),
    e: common_vendor.o((...args) => $options.goOrders && $options.goOrders(...args)),
    f: common_vendor.o((...args) => $options.goCasualReserve && $options.goCasualReserve(...args)),
    g: common_vendor.o((...args) => $options.goBanquetReserve && $options.goBanquetReserve(...args)),
    h: common_vendor.o((...args) => $options.logout && $options.logout(...args))
  };
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/member/profile.js.map
