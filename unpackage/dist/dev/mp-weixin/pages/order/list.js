"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = {
  data() {
    return {
      orders: [
        {
          id: 1001,
          tableCode: "翡翠6",
          brief: "原只蒸鸡蛋 x1，茶树菇烧卖 x1...",
          time: "2026-02-09 12:13",
          amount: "54.00",
          statusText: "已支付 / 订单已完成"
        }
      ]
    };
  },
  methods: {
    goDetail(order) {
      common_vendor.index.navigateTo({
        url: `/pages/order/detail?id=${order.id}`
      });
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return {
    a: common_vendor.f($data.orders, (order, k0, i0) => {
      return {
        a: common_vendor.t(order.statusText),
        b: common_vendor.t(order.tableCode),
        c: common_vendor.t(order.brief),
        d: common_vendor.t(order.time),
        e: common_vendor.t(order.amount),
        f: order.id,
        g: common_vendor.o(($event) => $options.goDetail(order), order.id)
      };
    })
  };
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/order/list.js.map
