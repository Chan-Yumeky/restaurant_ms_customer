"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = {
  data() {
    return {
      form: {
        customerName: "",
        customerPhone: "",
        bookingDate: "",
        guestCount: "",
        remark: ""
      }
    };
  },
  methods: {
    submit() {
      common_vendor.index.showToast({ title: "已提交（示意）", icon: "success" });
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return {
    a: $data.form.customerName,
    b: common_vendor.o(($event) => $data.form.customerName = $event.detail.value),
    c: $data.form.customerPhone,
    d: common_vendor.o(($event) => $data.form.customerPhone = $event.detail.value),
    e: $data.form.bookingDate,
    f: common_vendor.o(($event) => $data.form.bookingDate = $event.detail.value),
    g: $data.form.guestCount,
    h: common_vendor.o(($event) => $data.form.guestCount = $event.detail.value),
    i: $data.form.remark,
    j: common_vendor.o(($event) => $data.form.remark = $event.detail.value),
    k: common_vendor.o((...args) => $options.submit && $options.submit(...args))
  };
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/reserve/banquet-form.js.map
