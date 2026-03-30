"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = {
  data() {
    return {
      items: [
        {
          id: 101,
          date: "2026-02-14",
          timeSlot: "晚市",
          venueName: "龙凤厅",
          tables: 30,
          statusText: "待审批"
        }
      ]
    };
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return {
    a: common_vendor.f($data.items, (item, k0, i0) => {
      return {
        a: common_vendor.t(item.date),
        b: common_vendor.t(item.timeSlot),
        c: common_vendor.t(item.statusText),
        d: common_vendor.t(item.venueName),
        e: common_vendor.t(item.tables),
        f: item.id
      };
    })
  };
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/reserve/banquet-list.js.map
