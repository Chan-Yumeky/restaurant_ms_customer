"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = {
  data() {
    return {
      defaultImage: "/static/logo.png",
      items: []
    };
  },
  onLoad() {
    this.items = [
      { id: 2, name: "原只蒸鸡蛋", price: 12, quantity: 1 }
    ];
  },
  computed: {
    totalCount() {
      return this.items.reduce((sum, i) => sum + i.quantity, 0);
    },
    totalAmount() {
      return this.items.reduce((sum, i) => sum + i.price * i.quantity, 0).toFixed(2);
    }
  },
  methods: {
    goBackMenu() {
      common_vendor.index.navigateBack();
    },
    goCheckout() {
      common_vendor.index.navigateTo({
        url: "/pages/ordering/checkout"
      });
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return {
    a: common_vendor.f($data.items, (item, k0, i0) => {
      return {
        a: item.imageUrl || $data.defaultImage,
        b: common_vendor.t(item.name),
        c: common_vendor.t(item.price),
        d: common_vendor.t(item.quantity),
        e: item.id
      };
    }),
    b: common_vendor.t($options.totalCount),
    c: common_vendor.t($options.totalAmount),
    d: common_vendor.o((...args) => $options.goBackMenu && $options.goBackMenu(...args)),
    e: common_vendor.o((...args) => $options.goCheckout && $options.goCheckout(...args))
  };
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/ordering/cart.js.map
