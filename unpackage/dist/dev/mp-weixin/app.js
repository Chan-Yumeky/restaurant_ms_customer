"use strict";
Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const common_vendor = require("./common/vendor.js");
if (!Math) {
  "./pages/index/index.js";
  "./pages/ordering/entry.js";
  "./pages/ordering/menu.js";
  "./pages/ordering/cart.js";
  "./pages/ordering/checkout.js";
  "./pages/order/list.js";
  "./pages/order/detail.js";
  "./pages/member/auth.js";
  "./pages/member/profile.js";
  "./pages/reserve/casual-form.js";
  "./pages/reserve/casual-list.js";
  "./pages/reserve/casual-detail.js";
  "./pages/reserve/banquet-form.js";
  "./pages/reserve/banquet-list.js";
  "./pages/reserve/banquet-detail.js";
}
const _sfc_main = {
  onLaunch: function() {
    common_vendor.index.__f__("log", "at App.vue:4", "App Launch");
  },
  onShow: function() {
    common_vendor.index.__f__("log", "at App.vue:7", "App Show");
  },
  onHide: function() {
    common_vendor.index.__f__("log", "at App.vue:10", "App Hide");
  }
};
function createApp() {
  const app = common_vendor.createSSRApp(_sfc_main);
  return {
    app
  };
}
createApp().app.mount("#app");
exports.createApp = createApp;
//# sourceMappingURL=../.sourcemap/mp-weixin/app.js.map
