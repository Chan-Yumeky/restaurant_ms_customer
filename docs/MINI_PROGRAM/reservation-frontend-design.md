## 预约模块（散客预订 & 婚宴预订）- 前端设计文档

> 版本：v0.1（草稿）  
> 适用范围：顾客端小程序中的**排队预约 / 预订功能**，包括普通桌位散客预订和婚宴预订。  
> 依赖后端文档：  
> - `docs/FRONTEND_MIGRATION/03-API接口文档-宴会服务.md`  
> - `docs/FRONTEND_MIGRATION/08-小程序扫码点餐设计.md`

---

### 1. 功能目标

在小程序首页为顾客提供两类预约能力：
- **散客预订**（普通就餐预约）—— 提前选日期、时段、人数和场地，提交预订申请；
- **婚宴预订**（大型宴会预约）—— 提前锁定婚宴场地和日期，由楼面经理审批。

顾客可以：
- 创建预订；
- 查看“我的预订”列表；
- 在允许的情况下取消自己的预订。

---

### 2. 页面与路由

> 实际路径以 `pages.json` 为准，以下为推荐命名。

- 公共入口：
  - `pages/index/index`：首页  
    - 中部两块功能入口：
      - 「**排队预约-桌位**」→ 散客预订相关页面；
      - 「**排队预约-宴会**」→ 婚宴预订相关页面。

- 散客预订相关：
  - `pages/reserve/casual-form`：散客预订表单页（创建预订）  
  - `pages/reserve/casual-list`：我的散客预订列表  
  - `pages/reserve/casual-detail`：散客预订详情页

- 婚宴预订相关：
  - `pages/reserve/banquet-form`：婚宴预订表单页  
  - `pages/reserve/banquet-list`：我的婚宴预订列表  
  - `pages/reserve/banquet-detail`：婚宴预订详情页

> 会员逻辑复用 `member-frontend-design.md`：  
> - 点击“排队预约”入口时，如无 `memberId`，先走会员注册页，然后再跳回对应预约入口。

---

### 3. 散客预订（普通桌位预订）

#### 3.1 可用后端接口（来自宴会服务文档）

- 创建散客预订：`POST /api/banquet/casual/reserve/create`  
- 取消散客预订：`POST /api/banquet/casual/reserve/{reserveId}/cancel?reason=xxx`  
- 查询“我的散客预订”：`GET /api/banquet/casual/reserve/my?phone=13800138000`

> 所有接口均**无需权限**，适合小程序端直接调用。

#### 3.2 预订表单页 `pages/reserve/casual-form`

- 表单字段（与接口字段对应）：
  - `customerName`：姓名（默认可从会员信息中带出，可编辑）；
  - `customerPhone`：手机号（默认为当前会员手机号，不可为空）；
  - `bookingDate`：日期选择器（`yyyy-MM-dd`）；
  - `timeSlot`：就餐时段（枚举：`MORNING/AFTERNOON/EVENING`，前端对应“早市/午市/晚市”）；
  - `venueId`：场地选择（目前可用简单下拉，后续可接“场地列表接口”做更友好选择）；
  - `guestCount`：就餐人数（数字输入，加减按钮）；
  - `remark`：备注（如“靠窗、生日”等）。

- 提交逻辑：
  1. 表单校验通过后，调用 `POST /api/banquet/casual/reserve/create`；
  2. 成功返回后：
     - 给出“预订提交成功，等待门店确认”的提示；
     - 跳转到 `pages/reserve/casual-detail` 或 `pages/reserve/casual-list`。

#### 3.3 我的散客预订列表 `pages/reserve/casual-list`

- 数据来源：
  - 使用当前会员手机号：`GET /api/banquet/casual/reserve/my?phone={phone}`；
  - 返回数据按创建时间倒序排列，文档已有示例。

- 列表项展示：
  - 预订日期 + 时段（如“2026-01-15 晚市”）；
  - 场地名称（`venueId` 映射，初期可只显示 ID）；
  - 人数；
  - 状态标签：
    - `PENDING` → “待审批”
    - `APPROVED` → “已通过”
    - `REJECTED` → “已拒绝”
    - `CANCELLED` → “已取消”

- 操作：
  - 点击列表项：进入预订详情页；
  - 在状态为 `PENDING/APPROVED` 时可展示“取消预订”按钮（是否允许 `APPROVED` 状态取消，可由业务决定）。

#### 3.4 散客预订详情 `pages/reserve/casual-detail`

- 内容：
  - 顶部展示当前状态与简单说明文案；
  - 关键信息：日期、时段、场地、人数、桌位号（如果已分配）、备注；
  - 创建时间与最后更新时间。

- 取消预订：
  - 按钮：在允许取消的状态下展示；
  - 调用接口：  
    `POST /api/banquet/casual/reserve/{reserveId}/cancel?reason=xxx`  
  - 成功后更新状态为 `CANCELLED`，并返回列表页刷新。

---

### 4. 婚宴预订（大型宴会）

#### 4.1 可用后端接口

- 创建婚宴预订：`POST /api/banquet/booking/create`  
- 取消婚宴预订：`POST /api/banquet/booking/{bookingId}/cancel`  
- 查询“我的婚宴预订”：`GET /api/banquet/booking/my?phone=13800138000`

> 同样均**无需权限**，用于小程序顾客端。

#### 4.2 婚宴预订表单 `pages/reserve/banquet-form`

- 字段：
  - `customerName`：姓名（同散客，默认用会员信息）；
  - `customerPhone`：手机号（同上）；
  - `bookingDate`：婚宴日期；
  - `timeSlot`：`MORNING/AFTERNOON/EVENING`；
  - `venueId`：场地（通常是婚宴大厅）；
  - `guestCount`：预计宾客人数；
  - `remark`：备注（如婚礼主题、特殊需求等）。

- 提交逻辑：
  - 调用 `POST /api/banquet/booking/create`；
  - 状态初始为 `PENDING`（待审批），需楼面经理审批；
  - 成功后跳转到婚宴预订详情页。

#### 4.3 我的婚宴预订列表 `pages/reserve/banquet-list`

- 数据来源：
  - `GET /api/banquet/booking/my?phone={phone}`；

- 展示：
  - 预订日期 + 时段；
  - 场地名称；
  - 预计宾客人数；
  - 状态标签：
    - `PENDING` → “待审批”
    - `APPROVED` → “已通过”
    - `REJECTED` → “已拒绝”
    - `CANCELLED` → “已取消”

- 操作：
  - 点击进入详情页；
  - 可在适当状态下展示“取消预订”（接口允许，但文档建议上线前增加校验：只能取消由自己手机号创建的预订）。

#### 4.4 婚宴预订详情 `pages/reserve/banquet-detail`

- 内容：
  - 顶部显示状态与门店名称；
  - 预订信息：日期、时段、场地、人数、备注；
  - 审批结果与时间（如果已审批）；
  - 预留区域：后续可展示与此预订关联的婚宴订单信息（如已创建婚宴订单的编号与金额概览）。

- 取消逻辑：
  - 调用：`POST /api/banquet/booking/{bookingId}/cancel`；
  - 成功后更新为 `CANCELLED` 并返回列表页。

---

### 5. 首页与“我的预订”入口

- 首页 `pages/index/index`：
  - 两个卡片入口：
    - 「桌位预订」→ `pages/reserve/casual-form`；
    - 「婚宴预订」→ `pages/reserve/banquet-form`；
  - 底部可增加“我的预订”快捷入口，跳到一个 Tab 式页面或简单菜单：
    - “我的散客预订” → `pages/reserve/casual-list`；
    - “我的婚宴预订” → `pages/reserve/banquet-list`。

- “我的”页面中的入口：
  - 在 `pages/member/profile` 中增加两个按钮：
    - “我的散客预订”；
    - “我的婚宴预订”；
  - 点击后进入各自的列表页。

---

### 6. 简要接口映射表

| 模块 | 功能 | 接口 |
|------|------|------|
| 散客预订 | 创建预订 | `POST /api/banquet/casual/reserve/create` |
| 散客预订 | 查看单条预订详情 | `GET /api/banquet/casual/reserve/{reserveId}` |
| 散客预订 | 取消预订 | `POST /api/banquet/casual/reserve/{reserveId}/cancel` |
| 散客预订 | 我的预订列表（按手机号） | `GET /api/banquet/casual/reserve/my?phone={phone}` |
| 散客预订 | 我的预订列表（按会员ID） | `GET /api/banquet/casual/reserve/my/by-member/{memberId}` |
| 婚宴预订 | 创建预订 | `POST /api/banquet/booking/create` |
| 婚宴预订 | 取消预订 | `POST /api/banquet/booking/{bookingId}/cancel` |
| 婚宴预订 | 我的预订列表（按手机号） | `GET /api/banquet/booking/my?phone={phone}` |
| 婚宴预订 | 我的预订列表（按会员ID） | `GET /api/banquet/booking/my/by-member/{memberId}` |

---

### 7. 业务规则与待确认点

1. **手机号与会员ID来源**  
   - 已登录会员时，建议“我的预订”优先使用当前登录会员的 `memberId` 调用 `by-member` 接口；  
   - 如存在“未注册会员也能预订”的场景，可允许手动输入手机号并调用按 `phone` 查询的接口。

2. **取消预订的限制**  
   - 当前后端接口对取消条件描述较为宽松，建议上线前在后端增加校验：  
     - 只能取消“自己手机号创建”的预订；  
     - 对 `APPROVED` 状态是否允许取消需业务确认。

3. **场地信息展示**  
   - 目前文档通过 `venueId` 标识场地，前端可先写死简单映射表；  
   - 后续如有“场地列表接口”，可在表单中改为下拉选择并展示更完整的信息（如厅名、容量等）。

4. **与婚宴订单的后续联动**  
   - 宴会服务中还有“婚宴订单”和“锁厅”流程，本阶段小程序仅实现预订申请与查看；  
   - 如需在顾客端展示婚宴订单进度和金额，后续可在此文档基础上再扩展一版。

本设计文档后续会根据实际开发与后端联调情况进行更新。

---

### 8. 后端接口终版清单（已实现，预约相关）

**散客预订：**
- 创建预订：`POST /api/banquet/casual/reserve/create`
- 取消预订：`POST /api/banquet/casual/reserve/{reserveId}/cancel`
- 我的预订列表（推荐）：`GET /api/banquet/casual/reserve/my/by-member/{memberId}`
- 我的预订列表（兼容）：`GET /api/banquet/casual/reserve/my?phone={phone}`

**婚宴预订：**
- 创建预订：`POST /api/banquet/booking/create`
- 取消预订：`POST /api/banquet/booking/{bookingId}/cancel`
- 我的婚宴预订列表（推荐）：`GET /api/banquet/booking/my/by-member/{memberId}`
- 我的婚宴预订列表（兼容）：`GET /api/banquet/booking/my?phone={phone}`

> 预约相关页面只要围绕本节列出的接口实现，即可完整覆盖“创建预订 / 我的预订列表 / 取消预订”三大功能。
