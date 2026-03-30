# API 接口文档 - 财务和后厨服务

## 💰 财务服务（finance-service）

**服务路径**：`/api/finance/**`

---

### 1. 获取收入统计 ⚠️ 需要权限

**接口地址**：`GET /api/finance/revenue`

**权限要求**：`FINANCE_MANAGER` 或 `BOSS` 或 `STORE_MANAGER`

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| date | LocalDate | 是 | 日期（格式：yyyy-MM-dd） |

**响应示例**：
```json
{
  "code": 200,
  "data": {
    "date": "2026-03-04",
    "totalRevenue": 50000.00,
    "wechatRevenue": 30000.00,
    "alipayRevenue": 15000.00,
    "cashRevenue": 5000.00,
    "orderCount": 50
  }
}
```

### 2. 生成日报表 ⚠️ 需要权限

**接口地址**：`POST /api/finance/report/daily`

**权限要求**：`FINANCE_MANAGER` 或 `STORE_MANAGER`

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| date | LocalDate | 是 | 报表日期 |
| laborCost | BigDecimal | 否 | 人工成本 |

### 3. 查询报表详情 ⚠️ 需要权限

**接口地址**：`GET /api/finance/report/{reportId}`

**权限要求**：`FINANCE_MANAGER` 或 `BOSS` 或 `STORE_MANAGER`

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| reportId | Long | 报表ID |

**响应示例**：
```json
{
  "code": 200,
  "data": {
    "id": 1,
    "reportType": "DAILY",
    "reportDate": "2026-03-04",
    "totalRevenue": 50000.00,
    "wechatRevenue": 30000.00,
    "alipayRevenue": 15000.00,
    "cashRevenue": 5000.00,
    "orderCount": 50,
    "laborCost": 5000.00,
    "profit": 45000.00,
    "createdAt": "2026-03-05T00:00:00"
  }
}
```

**说明**：
- 用于查看单个报表的详细信息
- 如果报表列表接口已返回完整信息，也可以直接使用列表接口

### 4. 获取报表列表 ⚠️ 需要权限

**接口地址**：`GET /api/finance/report/list`

**权限要求**：`FINANCE_MANAGER` 或 `BOSS` 或 `STORE_MANAGER`

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| startDate | LocalDate | 否 | 开始日期 |
| endDate | LocalDate | 否 | 结束日期 |
| reportType | String | 否 | 报表类型：DAILY/WEEKLY/MONTHLY |

### 4. 导出单个报表为 Excel ⚠️ 需要权限

**接口地址**：`GET /api/finance/report/{reportId}/export/excel`

**权限要求**：`FINANCE_MANAGER` 或 `BOSS` 或 `STORE_MANAGER`

**响应**：Excel 文件流

### 5. 导出单个报表为 PDF ⚠️ 需要权限

**接口地址**：`GET /api/finance/report/{reportId}/export/pdf`

**权限要求**：`FINANCE_MANAGER` 或 `BOSS` 或 `STORE_MANAGER`

**响应**：PDF 文件流

### 6. 批量导出报表为 Excel ⚠️ 需要权限

**接口地址**：`GET /api/finance/report/export/excel`

**权限要求**：`FINANCE_MANAGER` 或 `STORE_MANAGER`

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| startDate | LocalDate | 否 | 开始日期 |
| endDate | LocalDate | 否 | 结束日期 |
| reportType | String | 否 | 报表类型 |

**响应**：Excel 文件流

---

## 🍳 后厨服务（kitchen-service）

**服务路径**：`/api/kitchen/**`

---

### 1. 查询后厨批次列表（推荐） ⚠️ 需要权限

**接口地址**：`GET /api/kitchen/ticket/list`

**权限要求**：`KITCHEN_MANAGER` 或 `STORE_MANAGER`

**查询参数**：
| 参数名 | 类型 | 必填 | 说明 | 可选值 |
|--------|------|------|------|--------|
| status | String | 否 | 批次状态筛选 | PENDING, PREPARING, COMPLETED |

**响应示例**：
```json
{
  "code": 200,
  "data": [
    {
      "ticketId": 2002,
      "batchNo": 2,
      "ticketStatus": "PENDING",
      "ticketCreatedAt": "2026-03-20T12:40:00",
      "ticketCompletedAt": null,
      "orderId": 1001,
      "orderNo": "ORD20260320123000",
      "tableId": 50,
      "orderStatus": "PENDING",
      "totalAmount": 200.00,
      "customerName": "张三",
      "items": [
        {
          "id": 9001,
          "menuItemId": 5,
          "menuItemName": "宫保鸡丁",
          "quantity": 1
        }
      ]
    }
  ]
}
```

### 2. 开始制作批次（推荐） ⚠️ 需要权限

**接口地址**：`POST /api/kitchen/ticket/{ticketId}/start`

**权限要求**：`KITCHEN_MANAGER` 或 `STORE_MANAGER`

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| ticketId | Long | 批次ID |

**说明**：批次状态从 `PENDING` 变为 `PREPARING`。

### 3. 完成出菜批次（推荐） ⚠️ 需要权限

**接口地址**：`POST /api/kitchen/ticket/{ticketId}/complete`

**权限要求**：`KITCHEN_MANAGER` 或 `STORE_MANAGER`

**路径参数**：
| 参数名 | 类型 | 说明 |
|--------|------|------|
| ticketId | Long | 批次ID |

**说明**：
- 批次状态从 `PREPARING` 变为 `COMPLETED`；
- 完成后发布 `OrderCompletedEvent`（携带 `ticketId`/`batchNo`）；
- 供应链按 `ticket_id` 维度做幂等扣库存。

### 4. 兼容旧接口（逐步废弃） ⚠️ 需要权限

**接口地址**：
- `POST /api/kitchen/order/{orderId}/start`
- `POST /api/kitchen/order/{orderId}/complete`

**说明**：
- 旧接口仍可调用；
- 服务端会自动映射到该订单当前最早的待处理/制作中批次。

---

## 🔌 WebSocket 连接

### 厨房大屏实时推送

**连接地址**：`ws://localhost:8080/ws/kitchen-screen`

**消息格式（建议前端以 `tickets` 快照为准）**：

1. `NEW_ORDER`（首次下单）
```json
{
  "type": "NEW_ORDER",
  "orderId": 1001,
  "orderNo": "ORD20260320123000",
  "tableId": 50,
  "status": "PENDING",
  "totalAmount": 156.00,
  "customerName": "张三",
  "remark": "少辣",
  "createdAt": "2026-01-12T18:00:00",
  "tickets": [
    {
      "ticketId": 2001,
      "batchNo": 1,
      "status": "PENDING",
      "createdAt": "2026-01-12T18:00:05",
      "completedAt": null,
      "items": [
        { "menuItemId": 1, "menuItemName": "青椒炒土豆丝", "quantity": 2, "price": 28.00 }
      ]
    }
  ]
}
```

2. `ORDER_UPDATED`（订单更新：状态变更/加菜）
```json
{
  "type": "ORDER_UPDATED",
  "orderId": 1001,
  "orderNo": "ORD20260319123000",
  "tableId": 50,
  "status": "PAID",
  "totalAmount": 156.00,
  "updatedAt": "2026-03-19T12:35:00",
  "updateType": "STATUS_CHANGED",
  "tickets": [
    {
      "ticketId": 2001,
      "batchNo": 1,
      "status": "COMPLETED",
      "items": [
        { "menuItemId": 1, "menuItemName": "青椒炒土豆丝", "quantity": 2, "price": 28.00 }
      ]
    }
  ]
}
```

3. `TICKET_UPDATED`（后厨批次进度变化：PENDING → PREPARING / PREPARING → COMPLETED）
```json
{
  "type": "TICKET_UPDATED",
  "orderId": 1001,
  "orderNo": "ORD20260319123000",
  "tableId": 50,
  "ticketId": 2001,
  "batchNo": 1,
  "status": "PREPARING",
  "updatedAt": "2026-03-19T12:40:00",
  "tickets": [
    {
      "ticketId": 2001,
      "batchNo": 1,
      "status": "PREPARING",
      "items": [
        { "menuItemId": 1, "menuItemName": "青椒炒土豆丝", "quantity": 2, "price": 28.00 }
      ]
    }
  ]
}
```

---

**最后更新日期**：2026-03-20
