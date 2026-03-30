<template>
	<view class="page">
		<scroll-view class="scroll" scroll-y="true">
			<view class="card">
				<view class="card-title">订单菜品</view>
				<view class="item" v-for="item in items" :key="item.id">
					<image class="item-image" :src="item.imageUrl || defaultImage" mode="aspectFill" />
					<view class="item-info">
						<view class="item-name">{{ item.name }}</view>
						<view class="item-meta">
							<text>x{{ item.quantity }}</text>
							<text class="price">¥{{ item.price }}</text>
						</view>
					</view>
				</view>
				<view class="card-footer">
					<text>共 {{ totalCount }} 件菜品</text>
					<text>实付 ¥{{ paidAmount }}</text>
				</view>
				<view v-if="discountAmount > 0" class="card-footer discount-row">
					<text>优惠金额</text>
					<text>-¥{{ discountAmount }}</text>
				</view>
			</view>

			<view class="card">
				<view class="card-title">订单信息</view>
				<view class="info-row">
					<text>桌位号</text>
					<text>{{ tableDisplayName }}</text>
				</view>
				<view class="info-row">
					<text>订单号</text>
					<text>{{ orderData?.orderNo || orderData?.id || '-' }}</text>
				</view>
				<view class="info-row">
					<text>下单时间</text>
					<text>{{ orderTime || '-' }}</text>
				</view>
				<view class="info-row">
					<text>订单状态</text>
					<text>{{ statusText }}</text>
				</view>
			</view>
		</scroll-view>

		<!-- 待支付时显示底部“现在付款”按钮 -->
		<view class="footer" v-if="canPay">
			<button class="primary-btn" @tap="handlePay" :disabled="paying">
				{{ paying ? '支付中...' : '现在付款（模拟）' }}
			</button>
		</view>
	</view>
</template>

<script>
	import { get, post } from '@/utils/request.js'

	export default {
		data() {
			return {
				defaultImage: '/static/logo.png',
				orderId: null,
				orderData: null,
				tableId: null,
				tableToken: '',
				items: [],
				paying: false,
				hasPaid: false
			}
		},
		onLoad(query) {
			if (query && query.orderId) {
				this.orderId = query.orderId
			} else if (query && query.id) {
				// 兼容旧参数名
				this.orderId = query.id
			}

			if (!this.orderId) {
				uni.showToast({
					title: '缺少订单ID',
					icon: 'none'
				})
				setTimeout(() => {
					uni.navigateBack()
				}, 1500)
				return
			}

			this.tableId = query?.tableId ? Number(query.tableId) : null
			this.tableToken = query?.tableToken || ''
			if (!this.tableToken) {
				try {
					this.tableToken = uni.getStorageSync('tableToken') || ''
				} catch (e) {
					this.tableToken = ''
				}
			}

			this.loadOrderDetail()
		},
		onShow() {
			// 返回本页时刷新一次，确保支付后状态更新，隐藏底部按钮
			if (this.orderId) {
				this.loadOrderDetail()
			}
		},
		computed: {
			totalCount() {
				return this.items.reduce((sum, i) => sum + i.quantity, 0)
			},
			originalAmount() {
				return this.items
					.reduce((sum, i) => sum + Number(i.price || 0) * Number(i.quantity || 0), 0)
					.toFixed(2)
			},
			paidAmount() {
				const raw = this.orderData || {}
				const candidates = [
					raw.payableAmount,
					raw.actualAmount,
					raw.paidAmount,
					raw.finalAmount,
					raw.totalAmount
				]
				for (const value of candidates) {
					const n = Number(value)
					if (!Number.isNaN(n)) return n.toFixed(2)
				}
				return this.originalAmount
			},
			discountAmount() {
				const raw = this.orderData || {}
				const directDiscount = Number(
					raw.discountAmount ?? raw.couponDiscountAmount ?? raw.reduceAmount
				)
				if (!Number.isNaN(directDiscount) && directDiscount > 0) {
					return directDiscount.toFixed(2)
				}
				const original = Number(this.originalAmount)
				const paid = Number(this.paidAmount)
				const diff = original - paid
				return diff > 0 ? diff.toFixed(2) : '0.00'
			},
			tableDisplayName() {
				if (!this.orderData) return ''
				if (this.orderData.tableCode) return this.orderData.tableCode
				if (this.orderData.tableId) return `桌位${this.orderData.tableId}`
				return '当前桌位'
			},
			orderTime() {
				const createdAt = this.orderData?.createdAt || this.orderData?.createdTime
				if (!createdAt) return ''
				return String(createdAt).replace('T', ' ').substring(0, 19)
			},
			statusText() {
				const status = this.orderData?.status
				const map = {
					PENDING: '待支付 / 待结账',
					PAID: '已支付 / 订单已完成',
					CANCELLED: '已取消'
				}
				return map[status] || status || '未知状态'
			},
			// 是否可支付（待支付/已创建等）
			canPay() {
				const status = String(this.orderData?.status || '').toUpperCase()
				if (this.hasPaid) return false
				// 根据 Ticket 方案A：支付只允许在订单层 order.status == PENDING 时发起
				return status === 'PENDING'
			}
		},
		methods: {
			// 加载订单详情
			async loadOrderDetail() {
				try {
					const detail = await get(`/api/operation/ordering/order/${this.orderId}`, {}, {
						showLoading: true
					})

					// 文档中一般为 { order, items } 或直接就是订单对象，这里做兼容处理
					if (detail?.order) {
						this.orderData = detail.order
						this.items = Array.isArray(detail.items)
							? detail.items
							: Array.isArray(detail.order.items)
								? detail.order.items
								: []
					} else {
						this.orderData = detail
						this.items = Array.isArray(detail.items) ? detail.items : []
					}

					// 规范化 items 字段，便于模板使用
					this.items = this.items.map((it, idx) => ({
						id: it.id || it.menuItemId || idx,
						name: it.menuItemName || it.name || '',
						quantity: it.quantity || 0,
						price: it.price != null ? it.price : it.unitPrice != null ? it.unitPrice : 0,
						imageUrl: it.imageUrl || ''
					}))
				} catch (error) {
					console.error('加载订单详情失败:', error)
				}
			},

			// 支付订单（与结账页保持一致的模拟支付接口）
			async handlePay() {
				if (!this.orderId) return
				if (this.paying) return
				const tableId = Number(this.orderData?.tableId || this.tableId || 0)
				const tableToken = this.tableToken || uni.getStorageSync('tableToken') || ''
				if (!tableId || !tableToken) {
					uni.showToast({
						title: '桌位信息缺失，请返回点餐页重试',
						icon: 'none'
					})
					return
				}
				this.paying = true
				try {
					const requestData = {
						tableId,
						tableToken,
						paymentMethod: 'WECHAT',
						couponId: null
					}
					await post(`/api/operation/ordering/order/${this.orderId}/pay`, requestData, { showLoading: false })

					// 本地先行更新，立即隐藏按钮
					this.hasPaid = true
					if (this.orderData) {
						this.orderData = { ...this.orderData, status: 'PAID' }
					}

					// 若有桌位信息，视为本次用餐结束，清理本地标记
					try {
						const tableId = this.orderData?.tableId
						if (tableId) {
							uni.removeStorageSync(`currentOrderId_${tableId}`)
							uni.removeStorageSync(`orderSubmitted_${tableId}`)
						}
					} catch (_) {}

					uni.redirectTo({
						url: `/pages/order/detail-view?orderId=${this.orderId}`
					})
				} catch (e) {
					console.error('支付失败:', e)
				} finally {
					this.paying = false
				}
			}
		}
	}
</script>

<style>
	.page {
		min-height: 100vh;
		background-color: #F7F5F2;
		padding: 24rpx;
		box-sizing: border-box;
	}

	.scroll {
		max-height: 100%;
	}

	.card {
		background-color: #FFFFFF;
		border-radius: 24rpx;
		padding: 20rpx 24rpx;
		box-sizing: border-box;
		margin-bottom: 16rpx;
	}

	.card-title {
		font-size: 28rpx;
		color: #333333;
		margin-bottom: 12rpx;
	}

	.item {
		display: flex;
		padding: 12rpx 0;
		border-bottom-width: 1rpx;
		border-bottom-style: solid;
		border-bottom-color: #F0F0F0;
	}

	.item:last-child {
		border-bottom-width: 0;
	}

	.item-image {
		width: 120rpx;
		height: 120rpx;
		border-radius: 12rpx;
		margin-right: 16rpx;
		background-color: #F5F5F5;
	}

	.item-info {
		flex: 1;
		display: flex;
		flex-direction: column;
	}

	.item-name {
		font-size: 28rpx;
		color: #333333;
		margin-bottom: 8rpx;
	}

	.item-meta {
		display: flex;
		justify-content: space-between;
		font-size: 24rpx;
		color: #666666;
		margin-top: auto;
	}

	.price {
		color: #C8A057;
	}

	.card-footer {
		margin-top: 12rpx;
		display: flex;
		justify-content: space-between;
		font-size: 24rpx;
		color: #333333;
	}

	.discount-row {
		margin-top: 4rpx;
		color: #C97A3A;
	}

	.info-row {
		display: flex;
		justify-content: space-between;
		font-size: 24rpx;
		color: #555555;
		margin-bottom: 4rpx;
	}

	.footer {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		padding: 12rpx 24rpx 24rpx;
		background-color: #F7F5F2;
		box-sizing: border-box;
	}

	.primary-btn {
		height: 80rpx;
		line-height: 80rpx;
		border-radius: 999rpx;
		background-color: #C8A057;
		color: #FFFFFF;
		font-size: 28rpx;
	}
</style>

