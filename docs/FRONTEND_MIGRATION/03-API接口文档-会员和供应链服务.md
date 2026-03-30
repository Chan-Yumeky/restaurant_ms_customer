# API 接口文档 - 会员和供应链服务

## 👥 会员服务（member-service）

**服务路径**：`/api/member/**`

---

### 1. 注册会员

**接口地址**：`POST /api/member/register`

**请求参数**（使用 `application/x-www-form-urlencoded` 或 `multipart/form-data`）：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| phone | String | 是 | 手机号 |
| name | String | 否 | 姓名 |
| birthday | LocalDate | 否 | 生日（格式：yyyy-MM-dd） |

**说明**：此接口使用 `@RequestParam` 接收参数，不是 JSON 请求体

**响应示例**：
```json
{
  "code": 200,
  "data": {
    "id": 1,
    "phone": "13800138000",
    "name": "张三",
    "birthday": "1990-01-01",
    "points": 0,
    "totalConsumption": 0.00,
    "orderCount": 0
  }
}
```

### 2. 根据手机号查询会员

**接口地址**：`GET /api/member/phone/{phone}`

### 3. 根据ID查询会员

**接口地址**：`GET /api/member/{id}`

### 4. 查询所有会员

**接口地址**：`GET /api/member/list`

### 5. 查询会员概览信息（小程序端使用）

**接口地址**：`GET /api/member/overview/{memberId}`

**权限要求**：无需认证（小程序端使用）

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| memberId | Long | 会员ID |

**响应示例**：
```json
{
  "code": 200,
  "data": {
    "member": {
      "id": 1,
      "phone": "13800138000",
      "name": "张三",
      "birthday": "1990-01-01",
      "points": 500,
      "totalConsumption": 1500.00,
      "orderCount": 10
    },
    "couponStats": {
      "unusedCount": 3,
      "usedCount": 5,
      "expiredCount": 2
    }
  }
}
```

**字段说明**：
| 字段名 | 类型 | 说明 |
|--------|------|------|
| member | Object | 会员基本信息 |
| couponStats | Object | 优惠券统计信息 |
| couponStats.unusedCount | Integer | 未使用优惠券数量 |
| couponStats.usedCount | Integer | 已使用优惠券数量 |
| couponStats.expiredCount | Integer | 已过期优惠券数量 |

**说明**：
- 用于小程序"我的"页面，一次获取会员信息与优惠券统计
- 避免前端多次调用接口，提升性能

### 6. 增加积分

**接口地址**：`POST /api/member/{id}/points`

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| id | Long | 会员ID |

**请求参数**（使用 `application/x-www-form-urlencoded` 或 `multipart/form-data`）：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| points | Integer | 是 | 积分数量 |

**说明**：此接口使用 `@RequestParam` 接收参数，不是 JSON 请求体

> **自动积分说明**：对于小程序点餐产生的订单，正常支付完成后会自动根据订单金额为会员累积积分（按金额向下取整），一般情况下前端无需主动调用本接口，除非是运营后台进行手动调整。

---

## 🎫 优惠券管理

### 1. 查询会员的优惠券列表

**接口地址**：`GET /api/member/coupon/member/{memberId}`

**说明**：注意路径是 `/api/member/coupon/member/{memberId}`，因为 `CouponController` 的 `@RequestMapping("/member/coupon")` 加上 `@GetMapping("/member/{memberId}")` 组合而成

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| memberId | Long | 会员ID |

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 | 可选值 |
|--------|------|------|------|--------|
| status | String | 否 | 状态筛选 | UNUSED, USED, EXPIRED |

### 2. 使用优惠券

**接口地址**：`POST /api/member/coupon/{couponId}/use`

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| couponId | Long | 优惠券ID |

**请求参数**（使用 `application/x-www-form-urlencoded` 或 `multipart/form-data`）：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| orderId | Long | 是 | 订单ID |

**说明**：此接口使用 `@RequestParam` 接收参数，不是 JSON 请求体

> **自动核券说明**：对于在“支付确认页”选择并随支付请求传入的优惠券（`couponId`），后端会先绑定到订单，随后在订单支付成功后由会员服务自动核销。前端一般不需要主动调用本接口。该接口主要用于后台手工核销或异常修复场景。

### 3. 查询所有活跃的库存联动特价券

**接口地址**：`GET /api/member/coupon/stock/active`

**说明**：返回所有未过期且未使用的库存联动特价券

### 4. 手动创建优惠券

**接口地址**：`POST /api/member/coupon/create`

**请求参数**（使用 `application/x-www-form-urlencoded` 或 `multipart/form-data`）：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| memberId | Long | 否 | 会员ID（null表示库存联动特价券） |
| type | String | 是 | 类型：BIRTHDAY/BANQUET/STOCK |
| name | String | 是 | 优惠券名称 |
| amount | BigDecimal | 否 | 金额（满减券） |
| discount | BigDecimal | 否 | 折扣（折扣券） |
| minAmount | BigDecimal | 否 | 最低消费金额 |
| expireDate | LocalDate | 是 | 过期日期（格式：yyyy-MM-dd） |

**说明**：此接口使用 `@RequestParam` 接收参数，不是 JSON 请求体

---

## 📦 供应链服务（supply-chain-service）

**服务路径**：`/api/supply/**`

---

## 🧪 BOM 配方管理

### 1. 查询所有 BOM 配方 ⚠️ 需要权限

**接口地址**：`GET /api/supply/bom/list`

**权限要求**：`KITCHEN_MANAGER` 或 `STORE_MANAGER`

**响应示例**：
```json
{
  "code": 200,
  "data": [
    {
      "id": 1,
      "menuItemId": 1,
      "ingredientId": 1,
      "quantity": 0.12,
      "createdAt": "2026-01-01T00:00:00",
      "updatedAt": "2026-01-01T00:00:00"
    }
  ]
}
```

### 2. 根据菜品ID查询 BOM 配方 ⚠️ 需要权限

**接口地址**：`GET /api/supply/bom/menu-item/{menuItemId}`

**权限要求**：`KITCHEN_MANAGER` 或 `STORE_MANAGER`

### 3. 根据原材料ID查询 BOM 配方 ⚠️ 需要权限

**接口地址**：`GET /api/supply/bom/ingredient/{ingredientId}`

**权限要求**：`KITCHEN_MANAGER` 或 `STORE_MANAGER`

### 4. 创建 BOM 配方 ⚠️ 需要权限

**接口地址**：`POST /api/supply/bom/create`

**权限要求**：`KITCHEN_MANAGER` 或 `STORE_MANAGER`

**请求体**：
```json
{
  "menuItemId": 1,
  "ingredientId": 1,
  "quantity": 0.12
}
```

### 5. 更新 BOM 配方 ⚠️ 需要权限

**接口地址**：`PUT /api/supply/bom/{id}`

**权限要求**：`KITCHEN_MANAGER` 或 `STORE_MANAGER`

**请求体**：
```json
{
  "menuItemId": 1,
  "ingredientId": 1,
  "quantity": 0.15
}
```

### 6. 删除 BOM 配方 ⚠️ 需要权限

**接口地址**：`DELETE /api/supply/bom/{id}`

**权限要求**：`KITCHEN_MANAGER` 或 `STORE_MANAGER`

---

## 🥬 原材料管理

### 1. 查询所有原材料 ⚠️ 需要权限

**接口地址**：`GET /api/supply/ingredient/list`

**权限要求**：`KITCHEN_MANAGER` 或 `STORE_MANAGER`

**响应示例**：
```json
{
  "code": 200,
  "data": [
    {
      "id": 1,
      "name": "青椒",
      "unit": "kg",
      "stockQuantity": 50.00,
      "warningThreshold": 10.00,
      "version": 1,
      "createdAt": "2026-01-01T00:00:00",
      "updatedAt": "2026-01-01T00:00:00"
    }
  ]
}
```

### 2. 根据ID查询原材料 ⚠️ 需要权限

**接口地址**：`GET /api/supply/ingredient/{id}`

**权限要求**：`KITCHEN_MANAGER` 或 `STORE_MANAGER`

### 3. 创建原材料 ⚠️ 需要权限

**接口地址**：`POST /api/supply/ingredient/create`

**权限要求**：`KITCHEN_MANAGER` 或 `STORE_MANAGER`

**请求体**：
```json
{
  "name": "青椒",
  "unit": "kg",
  "stockQuantity": 0.00,
  "warningThreshold": 10.00
}
```

### 4. 更新原材料 ⚠️ 需要权限

**接口地址**：`PUT /api/supply/ingredient/{id}`

**权限要求**：`KITCHEN_MANAGER` 或 `STORE_MANAGER`

**请求体**：
```json
{
  "name": "青椒",
  "unit": "kg",
  "warningThreshold": 15.00
}
```

**说明**：不能直接修改库存数量，必须通过库存调整接口

### 5. 删除原材料 ⚠️ 需要权限

**接口地址**：`DELETE /api/supply/ingredient/{id}`

**权限要求**：`STORE_MANAGER`（仅店长）

### 6. 调整库存 ⚠️ 需要权限

**接口地址**：`POST /api/supply/ingredient/{id}/adjust-stock`

**权限要求**：`KITCHEN_MANAGER` 或 `STORE_MANAGER`

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| id | Long | 原材料ID |

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 | 可选值 |
|--------|------|------|------|--------|
| quantity | BigDecimal | 是 | 调整数量 | 正数（入库）、负数（出库）、盘点时传入实际数量 |
| type | String | 是 | 调整类型 | IN（入库）、OUT（出库）、INVENTORY（盘点） |
| reason | String | 否 | 调整原因 | |

**请求示例**：
```http
POST /api/supply/ingredient/1/adjust-stock?quantity=10.5&type=IN&reason=采购入库
```

**说明**：
- **IN（入库）**：`quantity` 为正数，库存增加
- **OUT（出库）**：`quantity` 为正数，库存减少（会检查库存是否充足）
- **INVENTORY（盘点）**：`quantity` 为实际库存数量，直接设置为该值

---

## 📊 库存查询（无需权限）

### 1. BOM自动扣减

**接口地址**：`POST /api/supply/inventory/deduct`

**请求体**：
```json
{
  "orderId": 1001,
  "items": [
    {
      "menuItemId": 1,
      "quantity": 2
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
    "deducted": true,
    "lowStockAlerts": [
      {
        "ingredientId": 1,
        "ingredientName": "青椒",
        "currentStock": 8.5,
        "warningThreshold": 10.0
      }
    ]
  }
}
```

### 2. 查看全部原材料库存

**接口地址**：`GET /api/supply/inventory/list`

**响应示例**：
```json
{
  "code": 200,
  "data": [
    {
      "id": 1,
      "name": "青椒",
      "unit": "kg",
      "stockQuantity": 50.00,
      "warningThreshold": 10.00
    }
  ]
}
```

### 3. 查看低库存原材料

**接口地址**：`GET /api/supply/inventory/low-stock`

**说明**：返回库存 <= 预警阈值的原材料列表

---

**最后更新日期**：2026-03-04
