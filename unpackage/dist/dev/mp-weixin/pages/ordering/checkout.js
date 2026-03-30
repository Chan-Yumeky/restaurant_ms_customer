"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = {
  methods: {
    goBackMenu() {
      common_vendor.index.navigateBack();
    },
    mockPay() {
      common_vendor.index.showToast({
        title: "模拟支付成功",
        icon: "success"
      });
      setTimeout(() => {
        common_vendor.index.redirectTo({
          url: "/pages/order/list"
        });
      }, 800);
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return {
    a: common_vendor.o((...args) => $options.goBackMenu && $options.goBackMenu(...args)),
    b: common_vendor.o((...args) => $options.mockPay && $options.mockPay(...args))
  };
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/ordering/checkout.js.map
