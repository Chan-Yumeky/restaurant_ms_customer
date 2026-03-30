"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = {
  data() {
    return {
      memberInfo: null,
      memberStats: {
        balance: 0,
        points: 0,
        coupons: 0
      }
    };
  },
  onShow() {
    this.loadMemberInfo();
  },
  computed: {
    memberDisplayName() {
      if (!this.memberInfo || !this.memberInfo.phone) {
        return "神秘顾客，欢迎光临";
      }
      const phone = this.memberInfo.phone;
      if (phone.length === 11) {
        return phone.substr(0, 3) + "****" + phone.substr(7);
      }
      return this.memberInfo.name || this.memberInfo.phone;
    }
  },
  methods: {
    loadMemberInfo() {
      try {
        const info = common_vendor.index.getStorageSync("memberInfo");
        if (info) {
          this.memberInfo = info;
        }
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/index/index.vue:95", "loadMemberInfo error", e);
      }
    },
    ensureMemberAndRun(target) {
      if (this.memberInfo && this.memberInfo.memberId) {
        if (typeof target.run === "function") {
          target.run();
        }
        return;
      }
      const from = target.name || "home";
      common_vendor.index.navigateTo({
        url: `/pages/member/auth?from=${encodeURIComponent(from)}`
      });
    },
    handleScanOrdering() {
      this.ensureMemberAndRun({
        name: "orderingEntry",
        run: () => {
          common_vendor.index.navigateTo({
            url: "/pages/ordering/entry"
          });
        }
      });
    },
    goCasualReserve() {
      this.ensureMemberAndRun({
        name: "casualReserve",
        run: () => {
          common_vendor.index.navigateTo({
            url: "/pages/reserve/casual-form"
          });
        }
      });
    },
    goBanquetReserve() {
      this.ensureMemberAndRun({
        name: "banquetReserve",
        run: () => {
          common_vendor.index.navigateTo({
            url: "/pages/reserve/banquet-form"
          });
        }
      });
    },
    goOrders() {
      common_vendor.index.navigateTo({
        url: "/pages/order/list"
      });
    },
    goMember() {
      common_vendor.index.switchTab({
        url: "/pages/member/profile"
      });
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return {
    a: common_vendor.t($options.memberDisplayName),
    b: common_vendor.t($data.memberStats.balance),
    c: common_vendor.t($data.memberStats.points),
    d: common_vendor.t($data.memberStats.coupons),
    e: common_vendor.o((...args) => $options.goMember && $options.goMember(...args)),
    f: common_vendor.o((...args) => $options.handleScanOrdering && $options.handleScanOrdering(...args)),
    g: common_vendor.o((...args) => $options.goCasualReserve && $options.goCasualReserve(...args)),
    h: common_vendor.o((...args) => $options.goBanquetReserve && $options.goBanquetReserve(...args)),
    i: common_vendor.o((...args) => $options.goOrders && $options.goOrders(...args))
  };
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/index/index.js.map
