<template>
	<view class="page">
		<view class="card">
			<view class="title">支付成功</view>
			<view class="amount-row" v-if="orderData">
				<text>本次订单金额</text>
				<text class="amount">¥{{ orderData.totalAmount ? orderData.totalAmount.toFixed(2) : '0.00' }}</text>
			</view>
			<view class="info-row" v-if="orderData">
				<text>桌位：</text>
				<text>{{ tableDisplayName }}</text>
			</view>
			<view class="info-row" v-if="orderData">
				<text>时间：</text>
				<text>{{ orderTime }}</text>
			</view>
			<view class="info-row" v-if="orderData && orderData.orderNo">
				<text>订单号：</text>
				<text>{{ orderData.orderNo }}</text>
			</view>
		</view>

		<view class="buttons">
			<button class="secondary-btn" @tap="goHome">返回首页</button>
			<button class="primary-btn" @tap="goOrderList">查看我的订单</button>
		</view>
	</view>
</template>

<script>
	import { get } from '@/utils/request.js'

	export default {
		data() {
			return {
				orderId: null,
				orderData: null,
				loading: false
			}
		},
		onLoad(query) {
			if (query && query.orderId) {
				this.orderId = query.orderId
				this.loadOrderDetail()
			} else {
				uni.showToast({
					title: '订单信息缺失',
					icon: 'none'
				})
				setTimeout(() => {
					uni.navigateBack()
				}, 1500)
			}
		},
		onBackPress(e) {
			// 拦截左上角返回，直接回到点餐列表页
			if (e.from === 'backbutton') {
				uni.navigateTo({
					url: '/pages/ordering/menu'
				})
				return true
			}
		},
		computed: {
			tableDisplayName() {
				if (!this.orderData) return ''
				if (this.orderData.tableCode) return this.orderData.tableCode
				if (this.orderData.tableId) return `桌位${this.orderData.tableId}`
				return '当前桌位'
			},
			orderTime() {
				if (!this.orderData || !this.orderData.createdAt) return ''
				// 格式化时间：2026-03-12T12:36:00 -> 2026-03-12 12:36:00
				return this.orderData.createdAt.replace('T', ' ').substring(0, 19)
			}
		},
		methods: {
			/**
			 * 加载订单详情
			 */
			async loadOrderDetail() {
				if (!this.orderId) return
				
				this.loading = true
				try {
					const orderDetail = await get(`/api/operation/ordering/order/${this.orderId}`, {}, {
						showLoading: true
					})
					
					if (orderDetail && orderDetail.order) {
						this.orderData = orderDetail.order
					}
				} catch (error) {
					console.error('加载订单详情失败:', error)
				} finally {
					this.loading = false
				}
			},
			
			goHome() {
				uni.switchTab({
					url: '/pages/index/index'
				})
			},
			goOrderList() {
				uni.navigateTo({
					url: '/pages/order/list?fromFlow=1'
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
		display: flex;
		flex-direction: column;
	}

	.card {
		background-color: #FFFFFF;
		border-radius: 24rpx;
		padding: 24rpx 28rpx;
		box-sizing: border-box;
	}

	.title {
		font-size: 32rpx;
		color: #333333;
		margin-bottom: 16rpx;
	}

	.amount-row {
		display: flex;
		justify-content: space-between;
		font-size: 28rpx;
		color: #333333;
		margin-bottom: 12rpx;
	}

	.amount {
		color: #C8A057;
		font-weight: 600;
	}

	.info-row {
		display: flex;
		justify-content: space-between;
		font-size: 24rpx;
		color: #555555;
		margin-bottom: 4rpx;
	}

	.buttons {
		margin-top: auto;
		padding-top: 24rpx;
		display: flex;
		justify-content: space-between;
	}

	.secondary-btn {
		flex: 1;
		height: 80rpx;
		line-height: 80rpx;
		border-radius: 999rpx;
		border-width: 1rpx;
		border-style: solid;
		border-color: #C8A057;
		color: #C8A057;
		background-color: #FFFFFF;
		margin-right: 16rpx;
		font-size: 28rpx;
	}

	.primary-btn {
		flex: 1;
		height: 80rpx;
		line-height: 80rpx;
		border-radius: 999rpx;
		background-color: #C8A057;
		color: #FFFFFF;
		font-size: 28rpx;
	}
</style>

