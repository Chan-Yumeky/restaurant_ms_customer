"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = {
  data() {
    return {
      tableId: null,
      tableCode: "",
      defaultImage: "/static/logo.png",
      categories: ["蒸蒸日上", "特色点心", "步步糕升", "炙烤领鲜"],
      activeCategoryIndex: 0,
      menuItems: [
        { id: 1, name: "碧绿素叶饺", price: 18, category: "蒸蒸日上" },
        { id: 2, name: "原只蒸鸡蛋", price: 12, category: "蒸蒸日上" },
        { id: 3, name: "茶树菇烧卖", price: 20, category: "特色点心" }
      ],
      cartMap: {}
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
      return "当前桌位";
    },
    activeMenuItems() {
      const cat = this.categories[this.activeCategoryIndex];
      return this.menuItems.filter((i) => i.category === cat);
    },
    totalCount() {
      return Object.values(this.cartMap).reduce((sum, n) => sum + n, 0);
    }
  },
  methods: {
    changeQty(item, delta) {
      const current = this.cartMap[item.id] || 0;
      const next = current + delta;
      if (next <= 0) {
        const copy = { ...this.cartMap };
        delete copy[item.id];
        this.cartMap = copy;
      } else {
        this.cartMap = {
          ...this.cartMap,
          [item.id]: next
        };
      }
    },
    goCart() {
      common_vendor.index.navigateTo({
        url: "/pages/ordering/cart"
      });
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: common_vendor.t($options.tableDisplayName),
    b: common_vendor.f($data.categories, (cat, index, i0) => {
      return {
        a: common_vendor.t(cat),
        b: cat,
        c: index === $data.activeCategoryIndex ? 1 : "",
        d: common_vendor.o(($event) => $data.activeCategoryIndex = index, cat)
      };
    }),
    c: common_vendor.f($options.activeMenuItems, (item, k0, i0) => {
      return common_vendor.e({
        a: item.imageUrl || $data.defaultImage,
        b: common_vendor.t(item.name),
        c: common_vendor.t(item.price),
        d: $data.cartMap[item.id]
      }, $data.cartMap[item.id] ? {
        e: common_vendor.o(($event) => $options.changeQty(item, -1), item.id),
        f: common_vendor.t($data.cartMap[item.id]),
        g: common_vendor.o(($event) => $options.changeQty(item, 1), item.id)
      } : {
        h: common_vendor.o(($event) => $options.changeQty(item, 1), item.id)
      }, {
        i: item.id
      });
    }),
    d: $options.totalCount > 0
  }, $options.totalCount > 0 ? {
    e: common_vendor.t($options.totalCount),
    f: common_vendor.o((...args) => $options.goCart && $options.goCart(...args))
  } : {});
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/ordering/menu.js.map
