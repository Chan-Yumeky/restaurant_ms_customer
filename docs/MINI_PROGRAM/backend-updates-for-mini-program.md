# 小程序顾客端需要的后端变更适配（无 WebSocket 接入版）

> 版本：v0.1  
> 适用范围：小程序“扫码点餐/结账/我的订单”（顾客端）。  
> 说明：厨房大屏 WebSocket 的改动已在后端完成；**本文件不要求小程序接入 WebSocket**，仅要求按后端校验规则处理支付/加菜/状态展示。

---

## 1. 顾客端需要理解的后端行为变化

### 1.1 支付仍是用订单层状态，但支付前会强校验“批次是否已完成”
小程序继续调用：
- `POST /api/operation/ordering/order/{orderId}/payment/preview`（可选，试算）
- `POST /api/operation/ordering/order/{orderId}/pay`（支付确认）

后端允许支付的条件是两段式：
1) 订单层必须是 `PENDING` 才允许支付  
2) 即使订单层是 `PENDING`，后端也会校验该订单下所有厨房批次 `kitchen_ticket.status` 都必须为 `COMPLETED`  

因此：小程序“显示/点击支付按钮”只看订单层即可，但“支付可能失败”是正常情况（例如还没出完菜）。

支付请求体建议：
```json
{
  "tableId": 50,
  "tableToken": "xxx",
  "paymentMethod": "WECHAT",
  "couponId": 1001
}
```

说明：
- `couponId` 在支付确认时传入（符合真实业务：结账页选券）；
- 不传 `couponId` 则按原价支付；
- 支付成功后会员服务会自动核销该券（如券有效且属于该会员）。

### 1.2 加菜严格限制：订单已支付/已取消后拒绝加菜
小程序继续调用：
- `POST /api/operation/ordering/order/{orderId}/items/add`

后端规则：
- 当订单层状态为 `PAID` 或 `CANCELLED` 时，直接返回业务异常（禁止加菜）

因此：小程序“加菜按钮是否可点”应仅当订单层是 `PENDING`。

---

## 2. 需要修改的页面与逻辑（按优先级）

### 2.1 结账页 `pages/ordering/checkout`
需要修改的点：
1) “现在付款”按钮的展示/可点击条件
   - 仅当 `order.status === "PENDING"` 时展示并允许点击
   - 当 `order.status` 为 `PAID` 或 `CANCELLED` 时，隐藏/禁用支付入口
2) 支付失败后的处理策略（必须做）
   - 捕获后端返回的业务异常（常见是：仍有菜品未完成出菜，稍后再支付）
   - 弹出友好提示，并建议用户稍后重试（或返回订单详情刷新状态）
3) 支付成功后的跳转
   - 后端成功后订单会变 `PAID`，桌位会释放
   - 前端保持原有流程：跳转到 `pages/order/list`

### 2.2 点餐页/购物车相关：加菜按钮所在页面
需要修改的点：
1) “加菜/继续加单”入口只在 `order.status === "PENDING"` 时可用
2) 如果用户在 UI 允许的情况下仍触发加菜失败
   - 以后端返回的业务异常文案为准提示
   - 同时刷新当前订单（建议调用 `GET /api/operation/ordering/order/current` 再渲染）

### 2.3 订单状态展示页 `pages/order/list`、`pages/order/detail`
需要修改的点（建议采用保守映射）：
1) 订单层 `status` 主要用于：
   - `PENDING`：进行中（待支付/待出完再支付）
   - `PAID`：已完成（已支付）
   - `CANCELLED`：已取消
2) 若你们目前把“制作中/已完成”完全映射成 `order.status` 的某些值，需要检查一致性
   - 后端“批次制作进度”来自 `kitchen_ticket.status`
   - **顾客端接口当前不直接提供 kitchen_ticket 进度细粒度**（除非你们另外做了 tickets 查询）
   - 因此顾客端建议只展示“订单进行中/已完成/已取消”，不要强行显示批次级别“第几批正在做”

---

## 3. 顾客端不需要做的事（重要）
1) **不需要接入厨房大屏 WebSocket**
2) 小程序也不需要处理 `NEW_ORDER / ORDER_UPDATED / TICKET_UPDATED` 等消息

---

## 4. 建议的接口对照表（小程序最终对接清单）

点餐闭环所需接口保持不变：
- `GET  /api/operation/ordering/order/current?tableId={tableId}&tableToken={tableToken}`
- `POST /api/operation/ordering/order/create`
- `POST /api/operation/ordering/order/{orderId}/items/add`
- `GET  /api/ordering/order/{orderId}`
- `POST /api/operation/ordering/order/{orderId}/payment/preview`
- `POST /api/operation/ordering/order/{orderId}/pay`
- 我的订单列表：
  - `GET /api/ordering/order/my/by-member/{memberId}`
  - 或 `GET /api/ordering/order/my/by-phone?phone=xxx`（兼容方案）

---

## 5. 联调验证用例（顾客端）

1) 创建订单后立即点击支付
   - 如果后厨批次还未出完：后端应返回业务异常，小程序应提示“稍后再支付”
2) 等后厨出完所有批次后再支付
   - 支付成功后，小程序应跳转列表页，订单状态显示为 `PAID`
3) 支付成功后尝试加菜
   - 后端应拒绝，小程序应显示业务异常提示，并刷新订单状态

