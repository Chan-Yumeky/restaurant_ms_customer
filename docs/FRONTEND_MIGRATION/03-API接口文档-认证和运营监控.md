# API 接口文档 - 认证和运营监控服务

## 📋 基础信息

### 网关地址
```
http://localhost:8080
```

### 统一响应格式
```json
{
  "code": 200,
  "message": "操作成功",
  "data": {},
  "timestamp": 1772619501537,
  "success": true
}
```

### 认证方式
所有需要认证的接口，需要在请求头中携带 JWT Token：
```
Authorization: Bearer {token}
```

---

## 🔐 认证服务（operation-monitor-service）

### 1. 员工登录

**接口地址**：`POST /api/operation/auth/login`

**权限要求**：无需认证

**请求参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| username | String | 是 | 用户名 |
| password | String | 是 | 密码 |

**请求示例**：
```http
POST /api/operation/auth/login
Content-Type: application/x-www-form-urlencoded

username=admin&password=admin123
```

**响应示例**：
```json
{
  "code": 200,
  "message": "eyJhbGciOiJIUzM4NCJ9...",
  "data": null,
  "timestamp": 1772619501537,
  "success": true
}
```

**说明**：
- `message` 字段就是 JWT Token，需要保存到前端（localStorage 或 sessionStorage）
- Token 有效期：7 天
- Token 中包含：`userId`、`username`、`role`

---

## 🪑 桌位管理（operation-monitor-service）

### 1. 查询所有桌位

**接口地址**：`GET /api/operation/table/list`

**权限要求**：无需认证

**响应示例**：
```json
{
  "code": 200,
  "data": [
    {
      "id": 1,
      "code": "L001",
      "venueId": 1,
      "capacity": 6,
      "status": "FREE",
      "bookable": true,
      "createdAt": "2026-01-25T12:33:47",
      "updatedAt": "2026-01-26T06:19:34"
    }
  ]
}
```

### 2. 根据ID查询桌位

**接口地址**：`GET /api/operation/table/{id}`

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| id | Long | 桌位ID |

### 3. 根据场地ID查询桌位列表

**接口地址**：`GET /api/operation/table/venue/{venueId}`

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| venueId | Long | 场地ID |

### 4. 根据状态查询桌位列表

**接口地址**：`GET /api/operation/table/status/{status}`

**路径参数**：
| 参数名 | 类型 | 说明 | 可选值 |
|--------|------|------|--------|
| status | String | 桌位状态 | FREE, RESERVED, OCCUPIED, LOCKED_BY_BANQUET |

### 5. 更新单个桌位状态

**接口地址**：`POST /api/operation/table/status`

**请求体**：
```json
{
  "tableId": 1,
  "status": "RESERVED",
  "reason": "散客预订"
}
```

### 6. 将桌位置为预订

**接口地址**：`POST /api/operation/table/{id}/reserve`

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| id | Long | 桌位ID |

### 7. 将桌位置为空闲

**接口地址**：`POST /api/operation/table/{id}/free`

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| id | Long | 桌位ID |

### 8. 批量更新桌位状态

**接口地址**：`POST /api/operation/table/status/batch`

**请求体**：
```json
{
  "updates": [
    {
      "tableId": 1,
      "status": "RESERVED"
    },
    {
      "tableId": 2,
      "status": "RESERVED"
    }
  ]
}
```

---

## 🏢 场地管理（operation-monitor-service）

### 1. 查询所有场地

**接口地址**：`GET /api/operation/venue/list`

**响应示例**：
```json
{
  "code": 200,
  "data": [
    {
      "id": 1,
      "name": "龙凤厅",
      "type": "HALL",
      "totalTables": 150,
      "createdAt": "2026-01-01T00:00:00",
      "updatedAt": "2026-01-01T00:00:00"
    }
  ]
}
```

### 2. 根据ID查询场地

**接口地址**：`GET /api/operation/venue/{id}`

---

## 📦 订单管理（operation-monitor-service）

### 1. 创建订单

**接口地址**：`POST /api/operation/order/create`

**请求体**：
```json
{
  "tableId": 1,
  "items": [
    {
      "menuItemId": 1,
      "quantity": 2,
      "price": 28.00
    }
  ]
}
```

**响应示例**：
```json
{
  "code": 200,
  "data": {
    "orderId": 1001,
    "tableId": 1,
    "totalAmount": 56.00,
    "status": "PENDING",
    "createdAt": "2026-01-12T18:00:00"
  }
}
```

### 2. 订单支付

**接口地址**：`POST /api/operation/order/{orderId}/pay`

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| orderId | Long | 订单ID |

**请求体**（`PayOrderRequest`）：
| 参数名 | 类型 | 必填 | 说明 | 可选值 |
|--------|------|------|------|--------|
| paymentMethod | String | 否 | 支付方式（默认 WECHAT） | WECHAT, ALIPAY, CASH |
| couponId | Long | 否 | 支付时选择的优惠券ID | |

**请求示例**：
```json
POST /api/operation/order/1001/pay
{
  "paymentMethod": "WECHAT",
  "couponId": 1001
}
```

**说明**：
- 推荐在支付确认页传入 `couponId`，后端会在支付事务内完成“校券+折扣计算+绑定订单”。
- 如果不传 `couponId`，则按原价支付。

### 2.1 支付试算（不落库）

**接口地址**：`POST /api/operation/order/{orderId}/payment/preview`

**请求体**（`PayOrderRequest`）：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| couponId | Long | 否 | 试算使用的优惠券ID |

**请求示例**：
```json
POST /api/operation/order/1001/payment/preview
{
  "couponId": 1001
}
```

### 3. 取消订单

**接口地址**：`POST /api/operation/order/{orderId}/cancel`

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| reason | String | 否 | 取消原因 |

### 4. 查询订单列表 ⚠️ 需要权限

**接口地址**：`GET /api/operation/order/list`

**权限要求**：`FLOOR_MANAGER` 或 `STORE_MANAGER` 或 `BOSS` 或 `FINANCE_MANAGER`

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 | 可选值 |
|--------|------|------|------|--------|
| status | String | 否 | 订单状态筛选 | PENDING, PAID, CANCELLED |
| tableId | Long | 否 | 桌位ID | |
| startDate | LocalDate | 否 | 开始日期（格式：yyyy-MM-dd） | |
| endDate | LocalDate | 否 | 结束日期（格式：yyyy-MM-dd） | |
| orderNo | String | 否 | 订单号（模糊查询） | |

**响应示例**：
```json
{
  "code": 200,
  "data": [
    {
      "id": 1001,
      "orderNo": "ORD20260112001",
      "tableId": 50,
      "tableCode": "龙50",
      "status": "PAID",
      "totalAmount": 156.00,
      "paymentMethod": "WECHAT",
      "customerName": "张三",
      "createdAt": "2026-01-12T18:00:00",
      "updatedAt": "2026-01-12T18:30:00"
    }
  ]
}
```

**说明**：
- 支持按状态、桌位、日期范围、订单号筛选
- 订单状态采用方案A：`PENDING`（可加菜/待支付）、`PAID`（已支付）、`CANCELLED`（已取消）
- Dashboard 仪表盘可以使用此接口统计今日订单数

---

## 🍽️ 顾客小程序点餐接口（operation-monitor-service）

> 说明：以下接口面向顾客小程序使用，网关前缀为 `/api/ordering/**`。  
> 内部复用运营监控服务的菜单与订单能力，并通过事件驱动联动后厨与库存。

### 1. 顾客菜单列表

**接口地址**：`GET /api/operation/ordering/menu/list`

**注意**：虽然控制器路径是 `/ordering`，但通过网关访问时需要加上 `/api/operation` 前缀

**权限要求**：无需认证（菜单公开）

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| categoryId | Long | 否 | 菜品分类ID（关联 menu_category 表） |

**响应示例**：
```json
{
  "code": 200,
  "data": [
    {
      "id": 1,
      "name": "碧绿素叶饺",
      "price": 18.00,
      "categoryId": 1,
      "categoryName": "蒸蒸日上",
      "description": "招牌素饺",
      "imageUrl": "https://example.com/image.jpg",
      "status": "ACTIVE",
      "createdAt": "2026-01-01T00:00:00",
      "updatedAt": "2026-01-01T00:00:00"
    }
  ]
}
```

**字段说明**：
| 字段名 | 类型 | 说明 |
|--------|------|------|
| categoryId | Long | 分类ID（关联 menu_category 表），用于筛选、分组、关联 |
| categoryName | String | 分类名称（如：蒸蒸日上），用于前端直接显示，由后端自动填充 |

**说明**：
- 默认只返回 `ACTIVE` 状态菜品
- 小程序可以先调用分类列表接口获取所有分类，然后按 `categoryId` 在左侧做分类导航，右侧展示菜品列表
- **前端可以直接使用 `categoryName` 显示分类名称，无需额外查询分类表**
- 前端也可以使用 `categoryId` 进行筛选、分组等操作

### 2. 顾客创建订单

**接口地址**：`POST /api/operation/ordering/order/create`

**权限要求**：无需员工角色（后续可扩展为顾客身份）

**请求体**（使用 `CustomerCreateOrderRequest`）：
```json
{
  "tableId": 50,
  "tableToken": "af32b0d0e54a4f0e9c3f8a1b2c3d4e5f",
  "customerName": "张三",
  "customerPhone": "13800138000",
  "remark": "少辣，忌香菜",
  "memberId": 1,
  "couponId": null,
  "items": [
    {
      "menuItemId": 1,
      "quantity": 2
    },
    {
      "menuItemId": 2,
      "quantity": 1
    }
  ]
}
```

**响应示例**：
```json
{
  "code": 200,
  "data": {
    "orderId": 1001,
    "tableId": 50,
    "orderNo": "ORD20260312001",
    "status": "PENDING",
    "totalAmount": 56.00,
    "customerName": "张三",
    "customerPhone": "13800138000",
    "remark": "少辣，忌香菜",
    "createdAt": "2026-03-12T12:36:00",
    "items": [
      {
        "id": 1,
        "menuItemId": 1,
        "menuItemName": "碧绿素叶饺",
        "quantity": 2,
        "price": 18.00,
        "subtotal": 36.00
      }
    ]
  }
}
```

**说明**：
- 下单成功后会触发 `OrderCreatedEvent`，并通过 WebSocket 推送到厨房大屏（`ws://localhost:8080/ws/kitchen-screen`）
- 后厨主管/厨师可在厨房大屏实时看到新订单和菜品明细
- 请求中必须携带正确的 `tableToken`，否则会返回 403，前端应通过桌码 URL 获取 `tableId` 和 `tableToken`

### 3. 顾客查看订单详情

**接口地址**：`GET /api/operation/ordering/order/{orderId}`

**权限要求**：无需员工角色（建议前端限制为仅查看当前桌/当前会话的订单）

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| orderId | Long | 订单ID |

**响应示例**：
```json
{
  "code": 200,
  "data": {
    "order": {
      "id": 1001,
      "orderNo": "ORD20260312001",
      "tableId": 50,
      "status": "PENDING",
      "totalAmount": 56.00,
      "customerName": "张三",
      "customerPhone": "13800138000",
      "remark": "少辣，忌香菜",
      "paymentMethod": null,
      "paymentTime": null,
      "createdAt": "2026-03-12T12:36:00",
      "updatedAt": "2026-03-12T12:36:00"
    },
    "items": [
      {
        "id": 1,
        "orderId": 1001,
        "menuItemId": 1,
        "menuItemName": "碧绿素叶饺",
        "quantity": 2,
        "price": 18.00,
        "subtotal": 36.00
      }
    ]
  }
}
```

**说明**：
- 前端小程序可使用此接口展示“已点菜品列表”和金额明细
- 支付前可先调用 `/api/operation/ordering/order/{orderId}/payment/preview` 试算；
- 支付时调用 `/api/operation/ordering/order/{orderId}/pay`，在请求体携带 `couponId`（可选）；
- 按方案A，支付前后端会校验该订单所有后厨批次已完成，否则返回 400（提示仍有菜品未完成出菜）。

### 3.1 顾客支付试算（免登录，桌码校验）

**接口地址**：`POST /api/operation/ordering/order/{orderId}/payment/preview`

**请求体**：
```json
{
  "tableId": 50,
  "tableToken": "af32b0d0e54a4f0e9c3f8a1b2c3d4e5f",
  "couponId": 1001
}
```

### 3.2 顾客支付订单（免登录，桌码校验）

**接口地址**：`POST /api/operation/ordering/order/{orderId}/pay`

**请求体**：
```json
{
  "tableId": 50,
  "tableToken": "af32b0d0e54a4f0e9c3f8a1b2c3d4e5f",
  "paymentMethod": "WECHAT",
  "couponId": 1001
}
```

### 4. 根据桌位查询当前订单

**接口地址**：`GET /api/operation/ordering/order/current`

**权限要求**：无需员工角色（通过桌码 token 校验）

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| tableId | Long | 是 | 桌位ID |
| tableToken | String | 是 | 桌码 token（来自二维码） |

**说明**：
- 返回当前桌位最新一笔进行中的订单（状态为 `PENDING`）
- 如果当前桌位没有进行中的订单，返回 404

### 5. 顾客加菜

**接口地址**：`POST /api/operation/ordering/order/{orderId}/items/add`

**权限要求**：无需员工角色（通过桌码 token 校验）

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| orderId | Long | 订单ID |

**请求体**：
```json
{
  "tableId": 50,
  "tableToken": "af32b0d0e54a4f0e9c3f8a1b2c3d4e5f",
  "items": [
    {
      "menuItemId": 3,
      "quantity": 1
    }
  ]
}
```

**说明**：
- 仅允许在 `PENDING` 状态订单上加菜（`PAID/CANCELLED` 禁止）
- 当前版本只支持“追加菜品”，不支持删除已点菜品

### 5. 查询订单详情 ⚠️ 需要权限

**接口地址**：`GET /api/operation/order/{orderId}`

**权限要求**：`FLOOR_MANAGER` 或 `STORE_MANAGER` 或 `BOSS` 或 `FINANCE_MANAGER`

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| orderId | Long | 订单ID |

**响应示例**：
```json
{
  "code": 200,
  "data": {
    "order": {
      "id": 1001,
      "orderNo": "ORD20260112001",
      "tableId": 50,
      "tableCode": "龙50",
      "status": "PAID",
      "totalAmount": 156.00,
      "paymentMethod": "WECHAT",
      "customerName": "张三",
      "createdAt": "2026-01-12T18:00:00",
      "updatedAt": "2026-01-12T18:30:00"
    },
    "items": [
      {
        "id": 1,
        "orderId": 1001,
        "menuItemId": 1,
        "menuItemName": "青椒炒土豆丝",
        "quantity": 2,
        "price": 28.00,
        "subtotal": 56.00
      }
    ]
  }
}
```

**说明**：
- 返回订单基本信息和订单明细（菜品列表）
- 用于散客订单管理页面查看订单详情

---

## 🍽️ 菜单管理（operation-monitor-service）

### 1. 查询菜单列表

**接口地址**：`GET /api/operation/menu/list`

**权限要求**：无需认证（菜单是公开的）

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| categoryId | Long | 否 | 菜品分类ID筛选 |
| status | String | 否 | 状态筛选（ACTIVE/INACTIVE），默认只返回 ACTIVE |

**响应示例**：
```json
{
  "code": 200,
  "data": [
    {
      "id": 1,
      "name": "青椒炒土豆丝",
      "price": 28.00,
      "categoryId": 14,
      "categoryName": "小炒类",
      "description": "经典家常菜",
      "imageUrl": "https://example.com/image.jpg",
      "status": "ACTIVE",
      "createdAt": "2026-01-01T00:00:00",
      "updatedAt": "2026-01-01T00:00:00"
    }
  ]
}
```

**字段说明**：
| 字段名 | 类型 | 说明 |
|--------|------|------|
| categoryId | Long | 分类ID（关联 menu_category 表），用于筛选、分组、关联 |
| categoryName | String | 分类名称（如：小炒类），用于前端直接显示，由后端自动填充 |

**说明**：
- 创建订单时需要选择菜品
- 默认只返回激活状态的菜品
- 支持按分类筛选（使用 `categoryId` 参数）
- **前端可以直接使用 `categoryName` 显示分类名称，无需额外查询分类表**
- 前端也可以使用 `categoryId` 进行筛选、分组等操作

---

### 2. 查询菜品分类列表

**接口地址**：`GET /api/operation/menu/category/list`

**权限要求**：无需认证（分类是公开的）

**响应示例**：
```json
{
  "code": 200,
  "data": [
    {
      "id": 1,
      "name": "蒸蒸日上",
      "code": "STEAMING_UP",
      "sortOrder": 1,
      "iconUrl": null,
      "description": null,
      "status": "ACTIVE",
      "createdAt": "2026-01-01T00:00:00",
      "updatedAt": "2026-01-01T00:00:00"
    },
    {
      "id": 2,
      "name": "特色点心",
      "code": "SPECIAL_DIM_SUM",
      "sortOrder": 2,
      "iconUrl": null,
      "description": null,
      "status": "ACTIVE",
      "createdAt": "2026-01-01T00:00:00",
      "updatedAt": "2026-01-01T00:00:00"
    }
  ]
}
```

**字段说明**：
| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | Long | 分类ID |
| name | String | 分类名称（如：蒸蒸日上） |
| code | String | 分类编码（如：STEAMING_UP） |
| sortOrder | Integer | 排序顺序（数字越小越靠前） |
| iconUrl | String | 分类图标URL（可选） |
| description | String | 分类描述（可选） |
| status | String | 状态：ACTIVE（启用）/INACTIVE（禁用） |

**说明**：
- 返回所有启用状态的分类，按 `sortOrder` 和 `name` 排序
- 用于小程序左侧分类导航
- 前端可以根据 `id` 匹配菜品列表中的 `categoryId` 进行分组显示

---

### 3. 根据ID查询分类详情

**接口地址**：`GET /api/operation/menu/category/{id}`

**权限要求**：无需认证

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| id | Long | 分类ID |

**响应示例**：
```json
{
  "code": 200,
  "data": {
    "id": 1,
    "name": "蒸蒸日上",
    "code": "STEAMING_UP",
    "sortOrder": 1,
    "iconUrl": null,
    "description": null,
    "status": "ACTIVE",
    "createdAt": "2026-01-01T00:00:00",
    "updatedAt": "2026-01-01T00:00:00"
  }
}
```

---

### 4. 管理端查询菜品列表（包含下架）

**接口地址**：`GET /api/operation/menu/manage/list`

**权限要求**：`STORE_MANAGER` 或 `BOSS` 或 `FLOOR_MANAGER`

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| categoryId | Long | 否 | 按分类筛选 |
| status | String | 否 | ACTIVE/INACTIVE |
| keyword | String | 否 | 菜品名称关键字（模糊搜索） |

---

### 5. 管理端新增菜品

**接口地址**：`POST /api/operation/menu/create`

**权限要求**：`STORE_MANAGER` 或 `BOSS`

**请求体**：
```json
{
  "name": "椒盐杏鲍菇",
  "price": 32.00,
  "categoryId": 14,
  "description": "外酥里嫩",
  "imageUrl": "https://example.com/menu/14.jpg",
  "status": "ACTIVE"
}
```

**校验规则**：
- `name` 不能为空
- `price` 必须大于 0
- `categoryId` 若传入必须存在
- `status` 仅支持 `ACTIVE/INACTIVE`（不传默认 `ACTIVE`）

---

### 6. 管理端更新菜品

**接口地址**：`PUT /api/operation/menu/{id}`

**权限要求**：`STORE_MANAGER` 或 `BOSS`

**说明**：
- 允许更新菜品名称、价格、分类、描述、图片、状态
- 若 `id` 不存在返回 404

---

### 7. 管理端菜品上下架

**接口地址**：`POST /api/operation/menu/{id}/status?status=ACTIVE|INACTIVE`

**权限要求**：`STORE_MANAGER` 或 `BOSS`

---

### 8. 管理端删除菜品

**接口地址**：`DELETE /api/operation/menu/{id}`

**权限要求**：`STORE_MANAGER` 或 `BOSS`

**说明**：
- 删除前会校验是否被 `recipe_bom` 引用
- 若已被引用，返回 400（提示先删除对应配方）

---

### 9. 管理端查询全部分类（包含禁用）

**接口地址**：`GET /api/operation/menu/category/manage/list`

**权限要求**：`STORE_MANAGER` 或 `BOSS` 或 `FLOOR_MANAGER`

---

### 10. 管理端新增/修改/启停/删除分类

**新增分类**：`POST /api/operation/menu/category/create`  
**更新分类**：`PUT /api/operation/menu/category/{id}`  
**分类启停**：`POST /api/operation/menu/category/{id}/status?status=ACTIVE|INACTIVE`  
**删除分类**：`DELETE /api/operation/menu/category/{id}`

**权限要求**：`STORE_MANAGER` 或 `BOSS`

**说明**：
- 分类编码 `code` 必须唯一
- 删除分类前会校验该分类下是否仍有菜品，若有则返回 400
- 分类状态仅支持 `ACTIVE/INACTIVE`

---

## 📊 仪表盘（operation-monitor-service）

### 1. 获取仪表盘数据

**接口地址**：`GET /api/operation/dashboard/summary`

**响应示例**：
```json
{
  "code": 200,
  "data": {
    "totalTables": 200,
    "freeTables": 150,
    "reservedTables": 30,
    "occupiedTables": 15,
    "lockedTables": 5,
    "todayOrders": 50,
    "todayRevenue": 15000.00
  }
}
```

**说明**：实际接口路径是 `/dashboard/summary`，通过网关访问为 `/api/operation/dashboard/summary`

---

## 🔌 WebSocket 连接

### 桌态实时推送

**连接地址**：`ws://localhost:8080/ws/table-status`

**连接示例**（JavaScript）：
```javascript
const ws = new WebSocket('ws://localhost:8080/ws/table-status');

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('收到桌态更新:', data);
  // data: { tableId, tableCode, venueId, oldStatus, newStatus, changeReason, changedAt }
};
```

**消息格式**：
```json
{
  "tableId": 1,
  "tableCode": "龙1",
  "venueId": 1,
  "oldStatus": "FREE",
  "newStatus": "RESERVED",
  "changeReason": "散客预订",
  "changedAt": "2026-01-12T18:00:00"
}
```

---

## 🔧 系统接口（可选）

### 健康检查

**接口地址**：`GET /api/operation/health/check`

**说明**：系统级别的健康检查接口，用于监控服务状态，前端通常不需要调用。

**响应示例**：
```json
{
  "code": 200,
  "data": {
    "status": "UP",
    "service": "operation-monitor-service",
    "timestamp": "2026-03-04T10:00:00"
  }
}
```

---

## ⚠️ 错误码说明

| 错误码 | 说明 |
|--------|------|
| 200 | 成功 |
| 400 | 参数错误 |
| 401 | 未登录或 Token 无效 |
| 403 | 权限不足 |
| 404 | 资源不存在 |
| 500 | 服务器错误 |

---

**最后更新日期**：2026-03-04
