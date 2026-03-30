# API 接口文档 - 宴会服务

## 📋 服务信息

**服务名称**：banquet-service  
**网关路径**：`/api/banquet/**`

---

## 🎉 婚宴预订管理

### 1. 创建婚宴预订

**接口地址**：`POST /api/banquet/booking/create`

**权限要求**：无需认证

**请求体**：
```json
{
  "customerName": "张三",
  "customerPhone": "13800138000",
  "bookingDate": "2026-02-14",
  "timeSlot": "EVENING",
  "venueId": 1,
  "guestCount": 200,
  "remark": "需要音响设备"
}
```

**字段说明**：
| 字段名 | 类型 | 必填 | 说明 | 可选值 |
|--------|------|------|------|--------|
| customerName | String | 是 | 客户姓名 | |
| customerPhone | String | 是 | 客户电话 | |
| bookingDate | LocalDate | 是 | 预订日期 | 格式：yyyy-MM-dd |
| timeSlot | String | 是 | 时段 | MORNING, AFTERNOON, EVENING |
| venueId | Long | 是 | 场地ID | |
| guestCount | Integer | 是 | 宾客人数 | |
| remark | String | 否 | 备注 | |

**响应示例**：
```json
{
  "code": 200,
  "data": {
    "id": 101,
    "customerName": "张三",
    "customerPhone": "13800138000",
    "bookingDate": "2026-02-14",
    "timeSlot": "EVENING",
    "venueId": 1,
    "guestCount": 200,
    "status": "PENDING",
    "createdAt": "2026-01-12T10:00:00"
  }
}
```

### 2. 审批婚宴预订

**接口地址**：`POST /api/banquet/booking/{bookingId}/approve`

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| bookingId | Long | 预订ID |

**说明**：审批后，预订状态从 `PENDING` 变为 `APPROVED`

### 3. 拒绝婚宴预订

**接口地址**：`POST /api/banquet/booking/{bookingId}/reject`

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| reason | String | 否 | 拒绝原因 |

### 4. 取消婚宴预订

**接口地址**：`POST /api/banquet/booking/{bookingId}/cancel`

### 5. 查询婚宴预订列表

**接口地址**：`GET /api/banquet/booking/list`

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| startDate | LocalDate | 否 | 开始日期（格式：yyyy-MM-dd） |
| endDate | LocalDate | 否 | 结束日期（格式：yyyy-MM-dd） |
| venueId | Long | 否 | 场地ID |

### 6. 按手机号查询我的婚宴预订（小程序端）

**接口地址**：`GET /api/banquet/booking/my`

**权限要求**：无需认证（小程序端使用）

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| phone | String | 是 | 客户手机号 |

**响应示例**：
```json
{
  "code": 200,
  "data": [
    {
      "id": 101,
      "venueId": 1,
      "bookingDate": "2026-02-14",
      "timeSlot": "EVENING",
      "reservedTables": 30,
      "status": "APPROVED",
      "customerName": "张三",
      "customerPhone": "13800138000",
      "totalAmount": null,
      "remark": "需要音响设备",
      "createdAt": "2026-01-12T10:00:00",
      "updatedAt": "2026-01-12T11:00:00"
    },
    {
      "id": 100,
      "venueId": 1,
      "bookingDate": "2026-03-01",
      "timeSlot": "EVENING",
      "reservedTables": 20,
      "status": "PENDING",
      "customerName": "张三",
      "customerPhone": "13800138000",
      "totalAmount": null,
      "remark": "公司年会",
      "createdAt": "2026-01-15T09:00:00",
      "updatedAt": "2026-01-15T09:00:00"
    }
  ]
}
```

**说明**：
- 返回该手机号的所有婚宴预订记录，按创建时间倒序排列（最新的在前）
- 适用于小程序"我的预订"页面，顾客可以查看自己的所有婚宴预订记录
- `status` 为 `PENDING` 表示待审批，`APPROVED` 表示已通过审批

### 7. 按会员ID查询我的婚宴预订（小程序端使用）

**接口地址**：`GET /api/banquet/booking/my/by-member/{memberId}`

**权限要求**：无需认证（小程序端使用）

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| memberId | Long | 会员ID |

**响应示例**：
```json
{
  "code": 200,
  "data": [
    {
      "id": 101,
      "venueId": 1,
      "bookingDate": "2026-02-14",
      "timeSlot": "EVENING",
      "reservedTables": 30,
      "status": "APPROVED",
      "customerName": "张三",
      "customerPhone": "13800138000",
      "memberId": 1,
      "totalAmount": null,
      "remark": "需要音响设备",
      "createdAt": "2026-01-12T10:00:00",
      "updatedAt": "2026-01-12T11:00:00"
    }
  ]
}
```

**说明**：
- 返回该会员的所有婚宴预订记录，按预订日期倒序排列
- 适用于小程序"我的预订"页面，推荐使用此接口（优先于按手机号查询）
- 如果会员未绑定，可以使用按手机号查询接口作为兼容方案

---

## 💰 婚宴订单管理

### 1. 创建婚宴订单

**接口地址**：`POST /api/banquet/order/create`

**请求体**：
```json
{
  "bookingId": 101,
  "depositAmount": 20000.00,
  "middleAmount": 30000.00,
  "middlePaymentDeadline": "2026-02-01",
  "items": [
    {
      "itemType": "MAIN_TABLE",
      "itemName": "主桌宴席费",
      "quantity": 2,
      "unitPrice": 5000.00,
      "remark": "备注信息（可选）"
    },
    {
      "itemType": "GUEST_TABLE",
      "itemName": "宾客宴席费",
      "quantity": 20,
      "unitPrice": 2000.00,
      "remark": "备注信息（可选）"
    },
    {
      "itemType": "VENUE",
      "itemName": "场地费",
      "quantity": 1,
      "unitPrice": 10000.00,
      "remark": "备注信息（可选）"
    },
    {
      "itemType": "BEVERAGE",
      "itemName": "酒水费",
      "quantity": 200,
      "unitPrice": 50.00,
      "remark": "备注信息（可选）"
    }
  ]
}
```

**费用类型说明**：
| 类型 | 说明 |
|------|------|
| MAIN_TABLE | 主桌宴席费（为双方父母、亲属等主宾准备的餐费） |
| GUEST_TABLE | 宾客宴席费（为普通宾客准备的餐费） |
| VENUE | 场地费（租赁婚宴场所的费用） |
| BEVERAGE | 酒水费（按人头计费或包场方式） |

**响应示例**：
```json
{
  "code": 200,
  "data": {
    "id": 1001,
    "bookingId": 101,
    "totalAmount": 70000.00,
    "depositAmount": 20000.00,
    "middleAmount": 30000.00,
    "finalAmount": 20000.00,
    "status": "DEPOSIT_PENDING",
    "middlePaymentDeadline": "2026-02-01",
    "createdAt": "2026-01-12T10:00:00"
  }
}
```

### 2. 支付定金

**接口地址**：`POST /api/banquet/order/{orderId}/pay-deposit`

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 | 可选值 |
|--------|------|------|------|--------|
| paymentMethod | String | 是 | 支付方式 | WECHAT, ALIPAY, CASH |

**说明**：支付后，订单状态从 `DEPOSIT_PENDING` 变为 `DEPOSIT_PAID`

### 3. 支付中期款

**接口地址**：`POST /api/banquet/order/{orderId}/pay-middle`

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 | 可选值 |
|--------|------|------|------|--------|
| paymentMethod | String | 是 | 支付方式 | WECHAT, ALIPAY, CASH |

**说明**：
- 支付后，订单状态从 `DEPOSIT_PAID` 变为 `MIDDLE_PAID`
- 支付中期款后，预订日期当天会自动锁厅

### 4. 标记婚宴完成

**接口地址**：`POST /api/banquet/order/{orderId}/mark-banquet-completed`

**说明**：婚宴结束后调用，订单状态从 `MIDDLE_PAID` 变为 `BANQUET_COMPLETED`

### 5. 支付尾款

**接口地址**：`POST /api/banquet/order/{orderId}/pay-final`

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 | 可选值 |
|--------|------|------|------|--------|
| paymentMethod | String | 是 | 支付方式 | WECHAT, ALIPAY, CASH |

**说明**：支付后，订单状态从 `BANQUET_COMPLETED` 变为 `FULL_PAID`

### 6. 标记订单完成

**接口地址**：`POST /api/banquet/order/{orderId}/mark-completed`

**说明**：订单状态从 `FULL_PAID` 变为 `COMPLETED`，自动解锁桌位

### 7. 查询订单列表 ⚠️ 需要权限

**接口地址**：`GET /api/banquet/order/list`

**权限要求**：`FLOOR_MANAGER` 或 `STORE_MANAGER` 或 `BOSS`

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 | 可选值 |
|--------|------|------|------|--------|
| status | String | 否 | 订单状态筛选 | DEPOSIT_PENDING, DEPOSIT_PAID, MIDDLE_PAID, BANQUET_COMPLETED, FULL_PAID, COMPLETED, CANCELLED, EXPIRED |
| startDate | LocalDate | 否 | 开始日期（格式：yyyy-MM-dd） | |
| endDate | LocalDate | 否 | 结束日期（格式：yyyy-MM-dd） | |
| customerPhone | String | 否 | 客户电话（模糊查询） | |
| orderNo | String | 否 | 订单号（模糊查询） | |

**响应示例**：
```json
{
  "code": 200,
  "data": [
    {
      "id": 1001,
      "orderNo": "BAN20260214001",
      "bookingId": 101,
      "customerName": "张三",
      "customerPhone": "13800138000",
      "venueId": 1,
      "venueName": "龙凤厅",
      "bookingDate": "2026-02-14",
      "timeSlot": "EVENING",
      "fullAmount": 70000.00,
      "depositAmount": 20000.00,
      "middleAmount": 30000.00,
      "finalAmount": 20000.00,
      "paidDeposit": 20000.00,
      "paidMiddle": 0.00,
      "paidFinal": 0.00,
      "status": "DEPOSIT_PAID",
      "middlePaymentDeadline": "2026-02-01",
      "createdAt": "2026-01-12T10:00:00",
      "updatedAt": "2026-01-12T10:00:00"
    }
  ]
}
```

**说明**：
- 支持按状态、日期范围、客户信息、订单号筛选
- 返回的订单列表包含关联的预订和场地信息
- 锁厅日历页面可以查询已支付中期款的订单（`status=MIDDLE_PAID`）

### 8. 查询订单详情

**接口地址**：`GET /api/banquet/order/{orderId}`

**响应示例**：
```json
{
  "code": 200,
  "data": {
    "id": 1001,
    "bookingId": 101,
    "totalAmount": 70000.00,
    "depositAmount": 20000.00,
    "middleAmount": 30000.00,
    "finalAmount": 20000.00,
    "paidDeposit": 20000.00,
    "paidMiddle": 0.00,
    "paidFinal": 0.00,
    "status": "DEPOSIT_PAID",
    "middlePaymentDeadline": "2026-02-01",
    "items": [
      {
        "id": 1,
        "itemType": "MAIN_TABLE",
        "itemName": "主桌宴席费",
        "quantity": 2,
        "unitPrice": 5000.00,
        "subtotal": 10000.00,
        "remark": "备注信息"
      }
    ],
    "createdAt": "2026-01-12T10:00:00",
    "updatedAt": "2026-01-12T10:00:00"
  }
}
```

### 9. 管理员取消订单 ⚠️ 需要权限

**接口地址**：`POST /api/banquet/admin/order/{orderId}/cancel`

**权限要求**：`FLOOR_MANAGER` 或 `STORE_MANAGER`

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| reason | String | 否 | 取消原因 |

**说明**：
- 只能取消 `DEPOSIT_PENDING`、`DEPOSIT_PAID`、`MIDDLE_PAID` 状态的订单
- 取消后不退款（按合同约定）
- 如果已锁定桌位，会自动解锁

---

## 🍽️ 散客预订管理

### 1. 创建散客预订

**接口地址**：`POST /api/banquet/casual/reserve/create`

**请求体**：
```json
{
  "customerName": "李四",
  "customerPhone": "13900139000",
  "bookingDate": "2026-01-15",
  "timeSlot": "EVENING",
  "venueId": 1,
  "guestCount": 4,
  "remark": "靠窗位置"
}
```

### 2. 审批散客预订

**接口地址**：`POST /api/banquet/casual/reserve/{reserveId}/approve`

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| tableId | Long | 否 | 分配的桌位ID（可选） |

### 3. 拒绝散客预订

**接口地址**：`POST /api/banquet/casual/reserve/{reserveId}/reject`

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| reason | String | 否 | 拒绝原因 |

### 4. 取消散客预订

**接口地址**：`POST /api/banquet/casual/reserve/{reserveId}/cancel`

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| reserveId | Long | 预订ID |

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| reason | String | 否 | 取消原因 |

### 5. 查询待审批的散客预订

**接口地址**：`GET /api/banquet/casual/reserve/pending`

### 6. 查询散客预订列表

**接口地址**：`GET /api/banquet/casual/reserve/list`

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| startDate | LocalDate | 否 | 开始日期 |
| endDate | LocalDate | 否 | 结束日期 |
| venueId | Long | 否 | 场地ID |

### 7. 查询单条散客预订详情

**接口地址**：`GET /api/banquet/casual/reserve/{reserveId}`

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| reserveId | Long | 预订ID |

**权限要求**：无需认证（建议前端仅查询“自己的”预订）

**说明**：
- 用于小程序或后台在取消/操作后刷新单条预订的最新状态；
- 如果预订不存在，返回 404。

### 8. 按手机号查询我的散客预订（小程序端）

**接口地址**：`GET /api/banquet/casual/reserve/my`

**权限要求**：无需认证（小程序端使用）

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| phone | String | 是 | 客户手机号 |

**响应示例**：
```json
{
  "code": 200,
  "data": [
    {
      "id": 201,
      "venueId": 1,
      "tableId": 50,
      "bookingDate": "2026-01-15",
      "timeSlot": "EVENING",
      "status": "APPROVED",
      "customerName": "李四",
      "customerPhone": "13900139000",
      "guestCount": 4,
      "remark": "靠窗位置",
      "createdAt": "2026-01-10T14:30:00",
      "updatedAt": "2026-01-10T15:00:00"
    },
    {
      "id": 200,
      "venueId": 1,
      "tableId": null,
      "bookingDate": "2026-01-20",
      "timeSlot": "EVENING",
      "status": "PENDING",
      "customerName": "李四",
      "customerPhone": "13900139000",
      "guestCount": 6,
      "remark": "生日聚餐",
      "createdAt": "2026-01-12T10:00:00",
      "updatedAt": "2026-01-12T10:00:00"
    }
  ]
}
```

**说明**：
- 返回该手机号的所有散客预订记录，按创建时间倒序排列（最新的在前）
- 适用于小程序"我的预订"页面，顾客可以查看自己的所有预订记录
- `tableId` 为 `null` 表示待分配桌位（状态为 `PENDING` 或 `REJECTED`）

### 8. 按会员ID查询我的散客预订（小程序端使用）

**接口地址**：`GET /api/banquet/casual/reserve/my/by-member/{memberId}`

**权限要求**：无需认证（小程序端使用）

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| memberId | Long | 会员ID |

**响应示例**：
```json
{
  "code": 200,
  "data": [
    {
      "id": 201,
      "venueId": 1,
      "tableId": 50,
      "bookingDate": "2026-02-15",
      "timeSlot": "EVENING",
      "status": "APPROVED",
      "customerName": "张三",
      "customerPhone": "13800138000",
      "memberId": 1,
      "guestCount": 6,
      "remark": "靠窗位置",
      "createdAt": "2026-01-20T10:00:00",
      "updatedAt": "2026-01-20T11:00:00"
    }
  ]
}
```

**说明**：
- 返回该会员的所有散客预订记录，按创建时间倒序排列
- 适用于小程序"我的预订"页面，推荐使用此接口（优先于按手机号查询）
- 如果会员未绑定，可以使用按手机号查询接口作为兼容方案

---

## ⚙️ 定时任务管理（测试用）

### 1. 手动触发锁厅/解锁任务

**接口地址**：`POST /api/banquet/admin/task/trigger-table-lock`

**说明**：用于测试或补偿执行遗漏的任务

### 2. 手动触发超时订单检查任务

**接口地址**：`POST /api/banquet/admin/task/trigger-order-expire`

**说明**：用于测试或补偿执行遗漏的任务

---

## 📊 订单状态说明

| 状态 | 说明 |
|------|------|
| DEPOSIT_PENDING | 待付定金 |
| DEPOSIT_PAID | 已付定金 |
| MIDDLE_PAID | 已付中期款（已锁厅） |
| BANQUET_COMPLETED | 婚宴已完成 |
| FULL_PAID | 已付尾款 |
| COMPLETED | 订单完成（已解锁） |
| CANCELLED | 已取消 |
| EXPIRED | 已过期（中期款超时未付） |

---

**最后更新日期**：2026-03-04
