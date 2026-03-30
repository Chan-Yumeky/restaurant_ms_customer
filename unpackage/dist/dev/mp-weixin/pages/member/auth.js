"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = {
  data() {
    return {
      from: "home",
      phone: "",
      name: "",
      code: ""
    };
  },
  onLoad(query) {
    if (query && query.from) {
      this.from = decodeURIComponent(query.from);
    }
  },
  methods: {
    submit() {
      if (!this.phone || this.phone.length !== 11) {
        common_vendor.index.showToast({ title: "请填写正确的手机号", icon: "none" });
        return;
      }
      const memberInfo = {
        memberId: 1,
        phone: this.phone,
        name: this.name
      };
      common_vendor.index.setStorageSync("memberInfo", memberInfo);
      common_vendor.index.showToast({ title: "登录成功", icon: "success" });
      setTimeout(() => {
        common_vendor.index.navigateBack();
      }, 600);
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return {
    a: $data.phone,
    b: common_vendor.o(($event) => $data.phone = $event.detail.value),
    c: $data.name,
    d: common_vendor.o(($event) => $data.name = $event.detail.value),
    e: $data.code,
    f: common_vendor.o(($event) => $data.code = $event.detail.value),
    g: common_vendor.o((...args) => $options.submit && $options.submit(...args))
  };
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/member/auth.js.map
