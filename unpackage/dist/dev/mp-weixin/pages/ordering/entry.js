"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = {
  data() {
    return {
      tableId: null,
      tableCode: "",
      customerName: "神秘顾客"
    };
  },
  onLoad(query) {
    if (query && query.tableId) {
      this.tableId = query.tableId;
      this.tableCode = query.tableCode || "";
    }
  },
  computed: {
    tableDisplayName() {
      if (this.tableCode)
        return this.tableCode;
      if (this.tableId)
        return `桌位${this.tableId}`;
      return "未识别桌位";
    }
  },
  methods: {
    handleOrderNow() {
      common_vendor.index.navigateTo({
        url: "/pages/ordering/menu"
      });
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return {
    a: common_vendor.t($options.tableDisplayName),
    b: common_vendor.t($data.customerName),
    c: common_vendor.o((...args) => $options.handleOrderNow && $options.handleOrderNow(...args))
  };
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/ordering/entry.js.map
