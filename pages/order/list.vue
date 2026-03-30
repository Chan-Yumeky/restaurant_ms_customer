<template>
	<view class="page">
		<view class="header">
			<view class="title">我的订单</view>
			<view class="subtitle">展示当前会员或手机号下的历史订单</view>
		</view>

		<scroll-view class="list" scroll-y="true">
			<view
				class="order-card"
				v-for="order in orders"
				:key="order.id"
				@tap="goDetail(order)"
			>
				<view class="order-header">
					<text class="order-store">食在顺臻品盛宴</text>
					<text class="order-status">{{ order.statusText }}</text>
				</view>
				<view class="order-body">
					<view class="order-line">
						<text>桌位号</text>
						<text>{{ order.tableCode }}</text>
					</view>
					<view class="order-line">
						<text>菜品</text>
						<text>{{ order.brief }}</text>
					</view>
					<view class="order-line">
						<text>时间</text>
						<text>{{ order.time }}</text>
					</view>
				</view>
				<view class="order-footer">
					<text>实付 ¥{{ order.amount }}</text>
					<text class="detail-link">查看详情 &gt;</text>
				</view>
			</view>
		</scroll-view>
	</view>
</template>

<script>
	import { get } from '@/utils/request.js'

	export default {
		data() {
			return {
				orders: [],
				loading: false
			}
		},
		onShow() {
			this.loadOrders()
		},
		methods: {
			// 加载我的订单列表（优先按 memberId，其次按手机号）
			async loadOrders() {
				if (this.loading) return
				this.loading = true

                let memberInfo = null
				try {
					memberInfo = uni.getStorageSync('memberInfo') || null
				} catch (e) {
					console.error('读取会员信息失败:', e)
				}

				const memberId = memberInfo?.memberId
				const phone = memberInfo?.phone

				if (!memberId && !phone) {
					// 没有任何会员信息或手机号时给出提示
					uni.showToast({
						title: '请先在首页或“我的”中绑定会员信息',
						icon: 'none'
					})
					this.orders = []
					this.loading = false
					return
				}

				try {
					let list = []
					if (memberId) {
						// 按 memberId 查询
						list = await get(`/api/operation/ordering/order/my/by-member/${memberId}`, {}, {
							showLoading: true
						})
					} else if (phone) {
						// 退而求其次：按手机号查询
						list = await get('/api/operation/ordering/order/my/by-phone', { phone }, {
							showLoading: true
						})
					}

					if (!Array.isArray(list)) {
						this.orders = []
						return
					}

					// 映射成列表展示需要的结构
					this.orders = list.map(order => {
						const createdAt = order.createdAt || order.createdTime
						const timeText = createdAt
							? String(createdAt).replace('T', ' ').substring(0, 16)
							: ''

						// 简单生成菜品摘要：前几道菜名 + 总数
						let brief = ''
						if (Array.isArray(order.items) && order.items.length > 0) {
							const names = order.items.slice(0, 2).map(i => `${i.menuItemName || i.name || ''} x${i.quantity}`)
							brief = names.join('，')
							if (order.items.length > 2) {
								brief += ` 等共 ${order.items.length} 道菜`
							}
						}

						// 状态文案
						const statusMap = {
							PENDING: '待支付 / 待结账',
							PAID: '已支付 / 订单已完成',
							CANCELLED: '已取消'
						}
						const statusText = statusMap[order.status] || (order.status || '未知状态')

						const amountCandidates = [
							order.payableAmount,
							order.actualAmount,
							order.paidAmount,
							order.finalAmount,
							order.totalAmount
						]
						let finalAmount = 0
						for (const value of amountCandidates) {
							const n = Number(value)
							if (!Number.isNaN(n)) {
								finalAmount = n
								break
							}
						}

						return {
							id: order.id || order.orderId,
							tableCode: order.tableCode || (order.tableId ? `桌位${order.tableId}` : ''),
							brief: brief || '—',
							time: timeText,
							amount: finalAmount.toFixed(2),
							statusText
						}
					})
				} catch (error) {
					console.error('加载订单列表失败:', error)
					this.orders = []
				} finally {
					this.loading = false
				}
			},

			goDetail(order) {
				if (!order || !order.id) return
				uni.navigateTo({
					url: `/pages/order/detail?orderId=${order.id}`
				})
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

	.header {
		margin-bottom: 16rpx;
	}

	.title {
		font-size: 32rpx;
		color: #333333;
		margin-bottom: 4rpx;
	}

	.subtitle {
		font-size: 24rpx;
		color: #999999;
	}

	.list {
		max-height: 100%;
	}

	.order-card {
		background-color: #FFFFFF;
		border-radius: 24rpx;
		padding: 20rpx 24rpx;
		box-sizing: border-box;
		margin-bottom: 16rpx;
	}

	.order-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 12rpx;
	}

	.order-store {
		font-size: 28rpx;
		color: #333333;
	}

	.order-status {
		font-size: 24rpx;
		color: #999999;
	}

	.order-body {
		font-size: 24rpx;
		color: #555555;
	}

	.order-line {
		display: flex;
		justify-content: space-between;
		margin-bottom: 4rpx;
	}

	.order-footer {
		margin-top: 12rpx;
		display: flex;
		justify-content: space-between;
		align-items: center;
		font-size: 26rpx;
		color: #333333;
	}

	.detail-link {
		font-size: 24rpx;
		color: #C8A057;
	}


</style>

