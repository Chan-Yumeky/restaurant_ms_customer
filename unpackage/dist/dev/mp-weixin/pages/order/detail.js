"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = {
  data() {
    return {
      defaultImage: "/static/logo.png",
      items: [
        { id: 1, name: "石磨香滑肠粉", quantity: 1, price: 13 },
        { id: 2, name: "蒜香炸鸡中翼", quantity: 1, price: 20 },
        { id: 3, name: "黄金万两油条", quantity: 1, price: 18 }
      ]
    };
  },
  computed: {
    totalCount() {
      return this.items.reduce((sum, i) => sum + i.quantity, 0);
    },
    totalAmount() {
      return this.items.reduce((sum, i) => sum + i.price * i.quantity, 0).toFixed(2);
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return {
    a: common_vendor.f($data.items, (item, k0, i0) => {
      return {
        a: item.imageUrl || $data.defaultImage,
        b: common_vendor.t(item.name),
        c: common_vendor.t(item.quantity),
        d: common_vendor.t(item.price),
        e: item.id
      };
    }),
    b: common_vendor.t($options.totalCount),
    c: common_vendor.t($options.totalAmount)
  };
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/order/detail.js.map
