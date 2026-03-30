## 小程序扫码点餐模块 - 前端设计文档

> 版本：v0.1（草稿）  
> 适用范围：顾客端小程序的**扫码点餐闭环**（从扫码 → 点餐 → 结账 → 历史订单 / 订单详情）。  
> 依赖后端文档：  
> - `docs/FRONTEND_MIGRATION/03-API接口文档-认证和运营监控.md`  
> - `docs/FRONTEND_MIGRATION/08-小程序扫码点餐设计.md`  
> - `docs/FRONTEND_MIGRATION/09-订单状态流转说明.md`

---

### 1. 功能目标（用一句话理解）

顾客**扫桌上的二维码**或在小程序首页选择“扫码点餐”，即可：
- 看到当前门店与桌位信息（过渡页）
- 完成点餐 / 加菜
- 查看并确认本次账单，发起模拟支付
- 在“我的订单”里查看历史订单和详情

---

### 2. 入口与路由设计

#### 2.1 页面列表（建议命名，实际以 `pages.json` 为准）

- `pages/index/index`：小程序首页（普通打开时的默认页）  
- `pages/ordering/entry`：桌码过渡页（图1 类似的欢迎页）  
- `pages/ordering/menu`：点餐页（左侧分类 + 右侧菜品列表，图2/5/6）  
- `pages/ordering/cart`：下单页 / 购物车详情页（图7）  
- `pages/ordering/checkout`：结账页（图8，展示本单金额与明细）  
- `pages/order/list`：我的订单 / 历史订单列表页（图9）  
- `pages/order/detail`：订单详情页（图10/11）  
- `pages/member/auth`：会员注册 / 登录页（仅概略提及，详细见会员文档）

> 说明：本文件重点描述点餐相关页面，会员页和首页会在其他文档中详细展开。

#### 2.2 入口一：桌码扫描进入（主流程）

1. 顾客扫描桌码二维码，二维码内容建议为：
   - `https://your-domain.com/h5#/ordering?tableId=50&tableToken=xxx`
2. 小程序通过 `onLaunch` / `onShow` 或 `扫码入口` 获取参数：
   - `tableId`：桌位 ID（Long）
   - `tableToken`：桌码 token（String）
3. 小程序导航到 `pages/ordering/entry`，并全局保存：
   - `tableId`、`tableToken`
   - 门店名称 / logo（可写死为当前门店，或后续扩展接口）

#### 2.3 入口二：小程序首页进入

1. 顾客直接打开小程序 → `pages/index/index`（参考图3）。  
2. 首页上有「扫码点餐」入口：
   - 调起微信扫码能力，用户扫描桌码二维码；
   - 成功后解析出 `tableId + tableToken`，再进入 `pages/ordering/entry`，与入口一共享后续流程。

> 规则：**凡是进入“点餐流程”的路径，都必须能拿到 `tableId + tableToken`**。  
> 如果无法解析到这两个参数，需要给出友好提示，例如“请先扫描桌上的二维码再点餐”。

---

### 3. 会员逻辑与跳转规则（简要）

> 详细的会员注册 / 登录与“我的”页面，会在 `member-frontend-design.md` 中展开，这里只约定与点餐流程的配合。

- 需要会员身份的入口：
  - `pages/ordering/entry` 底部的「点餐」按钮
  - 底部 Tab 中的「我的」入口
- 基本规则：
  - 如果本地**没有 `memberId`**：
    - 点击上述入口时，统一跳转到 `pages/member/auth`（会员注册/登录页）；
    - 注册登录成功后，根据“来源页面”跳回对应页面：
      - 从过渡页来 → 回到 `pages/ordering/entry`，并继续跳点餐页；
      - 从“我的”来 → 进入“我的”主页。
  - 如果本地**已有 `memberId`**：
    - 直接继续原来的流程（过渡页 → 点餐页 / 我的页）。

---

### 4. 详细流程说明

#### 4.1 扫码点餐主流程（传统酒楼：先用餐后结账）

> 对应 `09-订单状态流转说明.md` 中的“流程一：传统酒楼流程”。

1. **扫码 → 过渡页**  
   - 入口：扫描桌码 / 首页点击“扫码点餐”并扫码成功。  
   - 页面：`pages/ordering/entry`  
   - 显示信息：
     - 门店名称（如“人人臻品盛宴”）
     - 桌位号（如“翡翠6”）
     - 顾客昵称（可默认为“神秘顾客”）
     - 会员卡基础信息（如果已有 `memberId`，可展示手机号脱敏、积分、优惠券数）
     - 右上角入口：“我的订单” 按钮（可跳到订单列表页）
   - 底部一个大按钮：“点餐”。

2. **过渡页 → 检查会员 → 点餐页**
   - 点击“点餐”：
     - 若无 `memberId`：跳转 `pages/member/auth` → 注册登录成功 → 自动回到 `pages/ordering/menu`。
     - 若已有 `memberId`：直接跳转 `pages/ordering/menu`。

3. **进入点餐页时恢复当前订单（如果有）**
   - 页面：`pages/ordering/menu`（图2/5/6）
   - 初次加载时逻辑：
     1. 先调用：  
        `GET /api/operation/ordering/order/current?tableId={tableId}&tableToken={tableToken}`
     2. 返回 200：
    - 说明当前桌已有未完结订单（状态为 `PENDING`）。  
        - 前端将返回的 `items` 恢复到本地购物车（数量按后端为准）。  
        - 界面表现：
          - 购物车浮标立即显示，数量为已点菜品数总和。
          - 顶部可提示“已为您恢复本桌当前订单”。
     3. 返回 404：
        - 当前桌暂无进行中订单，视为新订单，购物车为空。

4. **点餐与本地购物车**
   - 商品数据来源：
     - 分类列表：`GET /api/operation/menu/category/list`（获取所有分类）
     - 菜品列表：`GET /api/ordering/menu/list[?categoryId=xxx]`（可选按分类ID筛选）
     - 参考建议：首次进入先调用分类接口获取分类列表，然后调用菜品接口获取全部菜品，前端按 `categoryId` 分组；左侧分类，右侧菜品列表。
     - **注意**：菜品接口返回的数据已包含 `categoryName` 字段，前端可以直接使用该字段显示分类名称，无需额外匹配。
   - 购物车数据结构（示例）：
     ```json
     {
       "tableId": 50,
       "items": [
         { "menuItemId": 1, "name": "碧绿素叶饺", "price": 18.00, "quantity": 2 },
         { "menuItemId": 2, "name": "茶树菇烧卖", "price": 20.00, "quantity": 1 }
       ]
     }
     ```
   - 交互规则：
     - 未点任何菜时**不显示购物车浮标**；
     - 每次点击“＋”：
       - 当前菜品数量 +1，第一次加时在购物车中新建该条目；
       - 左下角购物车浮标出现 / 更新数量；
       - （可选）顶部飘字提示：“原只蒸鸡蛋 +1”。
     - 点击“－”：
       - 数量 -1，减到 0 时，从购物车移除该菜；
       - 全部菜品数量为 0 时，隐藏购物车浮标。

5. **从点餐页进入下单页（购物车详情）**
   - 入口：点击左下角购物车浮标。
   - 页面：`pages/ordering/cart`（图7）
   - 展示内容：
     - 按菜品分类分组展示（如"蒸蒸日上"分组标题）。
     - 分类名称可直接使用菜品数据中的 `categoryName` 字段，无需额外查询。
     - 每行包含：图片、菜名、单价、数量（可继续“＋/－”修改）。
     - 底部汇总：
       - 总份数（共 X 道菜）
       - 总金额（前端实时计算，仅用于展示）
   - 底部按钮：
     - “继续加单”：返回 `pages/ordering/menu`，保留购物车状态；
     - “现在下单”：进入结账页。

6. **结账页（确认账单）**
   - 页面：`pages/ordering/checkout`（图8 的改版）
   - 展示内容：
     - 标题：结账单  
     - 账单金额：当前本单应付金额（按本地购物车计算展示，真实金额以后端为准）  
     - 桌位号（如“翡翠7”）  
     - 订单明细列表：菜名 + 数量 + 单价
   - 底部按钮：
     - “继续加单”：同上，回 `pages/ordering/menu`；
     - “现在付款”：发起模拟支付流程。

7. **发起下单 & 支付（传统流程）**
   - 7.1 提交/追加订单
     - 如果通过 `order/current` 得知当前桌**没有订单**：
       - 调用创建订单接口：  
         `POST /api/ordering/order/create`  
       - 请求体（简化示例）：
         ```json
         {
           "tableId": 50,
           "tableToken": "xxx",
           "customerName": "张三",
           "customerPhone": "13800138000",
           "memberId": 1,
           "items": [
             { "menuItemId": 1, "quantity": 2 },
             { "menuItemId": 2, "quantity": 1 }
           ]
         }
         ```
       - 后端根据 `menuItemId` 重算价格与总金额，返回 `orderId` 等信息。
     - 如果 `order/current` 已有订单（加菜场景）：
       - 调用加菜接口：  
         `POST /api/operation/ordering/order/{orderId}/items/add`
       - 请求体同样包含 `tableId`、`tableToken` 与 `items`。
  - 7.2 支付（模拟）
    - 根据 `09-订单状态流转说明.md`，方案A要求：**所有后厨批次完成后才允许支付**。  
    - 小程序在结账页可以发起支付，但后端会做强校验：
       - 调用：`POST /api/operation/order/{orderId}/pay?paymentMethod=WECHAT`
       - 要求：
        - 仅在订单状态为 `PENDING` 时展示“现在付款”按钮；
        - 若后端返回“仍有菜品未完成出菜”，弹出提示并引导顾客稍后再支付；
         - 支付成功后：
           - 订单状态变为 `PAID`；
           - 桌位自动释放为 `FREE`；
           - 后端自动处理积分与优惠券。

8. **支付完成 → 历史订单列表**
   - 支付成功后，前端跳转到 `pages/order/list`（图9）。
   - 列表内容：
     - 每条记录展示：
       - 门店名称 + 桌位号
       - 下单时间
      - 状态标签（待支付 / 已支付 / 已取消，映射自状态枚举）
       - 简要菜品摘要（如显示前 2~3 道菜名 + “共 X 件菜品，合计 ¥xx”）
   - 数据来源（v0.1 简化方案）：
     - 当前后端暂未提供“按手机号/会员ID查询顾客散客订单”的专门接口；  
       初版可以：
       - 在本地 storage 维护一个“本设备创建过的订单 ID 列表”；  
       - 进入列表页时，依次调用 `GET /api/ordering/order/{orderId}` 拉取详情并缓存。  
     - 后续如增加后端查询接口，可在文档中补充并升级实现。

9. **订单详情页**
   - 页面：`pages/order/detail`（图10/11）
   - 展示内容：
     - 上半部分：菜品明细列表
       - 菜名、数量、单价、小计
     - 中部：总价、总件数
     - 下半部分：订单基础信息
       - 桌位号
       - 订单号
       - 业务流水号（如有）
       - 下单时间
       - 当前状态（映射为中文）
   - 数据来源：
     - 接口：`GET /api/ordering/order/{orderId}`  
     - 状态解释参照：`09-订单状态流转说明.md`

---

### 5. 关键业务规则汇总（前端视角）

- **桌位与订单关系**
  - 每个桌位在同一时刻只能有一笔“进行中的订单”（`PENDING` 状态）。
  - 点餐页加载时必须先尝试恢复当前订单。

- **购物车规则**
  - 数量为 0 的菜，不在购物车中出现；
  - 全部数量为 0 时隐藏购物车浮标；
  - 前端总价只做展示，**最终金额以后端返回为准**。

- **订单状态与支付按钮显示**
  - 支付按钮仅在订单状态为：`PENDING` 时展示；
  - 状态为 `PAID/CANCELLED` 时，不再展示“现在付款”，只展示账单内容。
  - 即使是 `PENDING`，支付时也必须通过后端“全部批次完成”校验。

- **错误与异常处理（简要）**
  - `401/403`：顾客端 `/api/ordering/**` 当前不要求 JWT，一般不会出现，如出现统一提示“当前不可下单，请联系服务员”。
  - `404`：
    - `order/current` 返回 404：视为新订单，正常点餐；
    - `ordering/order/{id}` 返回 404：订单可能被后台删除，提示“订单不存在或已删除”。

---

### 6. 接口映射速查表

| 前端功能 | 接口 | 说明 |
|----------|------|------|
| 加载分类列表 | `GET /api/operation/menu/category/list` | 获取所有启用的分类，用于左侧分类导航 |
| 加载菜单 | `GET /api/ordering/menu/list` | 支持 `categoryId` 筛选，默认仅返回 `ACTIVE` 菜品 |
| 获取当前桌订单 | `GET /api/operation/ordering/order/current` | 通过 `tableId + tableToken` 恢复未完成订单 |
| 创建订单 | `POST /api/operation/ordering/order/create` | 无历史订单时首次下单使用 |
| 顾客加菜 | `POST /api/operation/ordering/order/{orderId}/items/add` | 有当前订单时用于追加菜品 |
| 查看订单详情 | `GET /api/ordering/order/{orderId}` | 用于下单成功页 / 订单详情页 |
| 模拟支付 | `POST /api/operation/order/{orderId}/pay` | 通过 `paymentMethod=WECHAT` 等发起模拟支付 |
| 我的订单列表（按会员） | `GET /api/ordering/order/my/by-member/{memberId}` | 小程序“我的订单”推荐使用，按 `memberId` 查询 |
| 我的订单列表（按手机号，可选） | `GET /api/ordering/order/my/by-phone?phone=xxx` | 兼容未绑定会员的历史订单查询 |

---

### 7. 后续优化 / 待确认事项

1. **订单列表查询接口（已实现）**  
   - 后端已提供“按 `memberId` / 手机号查询顾客散客订单列表”的接口：  
     - `GET /api/ordering/order/my/by-member/{memberId}`  
     - `GET /api/ordering/order/my/by-phone?phone=xxx`  
   - 小程序实现时推荐优先使用 **`by-member`** 接口，将手机号方案作为兼容或特殊场景使用。
2. **飘字提示效果**  
   - 当前文档将其标记为“可选动画效果”，实现成本较高时可以先不做，不影响业务流程。
3. **先付款后上菜流程**  
   - 如需支持“点餐后立即支付再上菜”，前端可在结账页增加“现在付款（先付）”模式，  
     但需要结合 `09-订单状态流转说明.md` 中对后厨状态更新的限制谨慎设计，此处暂不展开。

本设计文档后续会根据实际开发情况和后端接口调整进行更新。

---

### 8. 后端接口终版清单（已实现）

**点餐与订单相关（小程序侧）**：
- 分类列表：`GET /api/operation/menu/category/list`
- 菜单加载：`GET /api/ordering/menu/list`
- 当前桌订单：`GET /api/operation/ordering/order/current`
- 创建订单：`POST /api/operation/ordering/order/create`
- 顾客加菜：`POST /api/operation/ordering/order/{orderId}/items/add`
- 订单详情：`GET /api/ordering/order/{orderId}`
- 模拟支付：`POST /api/operation/order/{orderId}/pay`
- 我的订单列表（推荐）：`GET /api/ordering/order/my/by-member/{memberId}`
- 我的订单列表（兼容）：`GET /api/ordering/order/my/by-phone?phone=xxx`

> 实际开发时，只要按本节列出的接口对接，就可以完整覆盖扫码点餐 + 历史订单列表 + 订单详情的全部需求。
