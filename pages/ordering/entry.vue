<template>
	<view class="page">
		<view class="card table-card">
			<view class="restaurant-name">食在顺臻品盛宴</view>
			<view class="table-label">桌位：</view>
			<view class="table-name">{{ tableDisplayName }}</view>
		</view>

		<view class="card welcome-card">
			<view class="welcome-title">{{ customerName }}</view>
			<view class="welcome-subtitle">欢迎光临</view>
		</view>

		<view class="member-summary">
			<view class="member-stat">
				<text class="stat-number">{{ memberStats.totalConsumption }}</text>
				<text class="stat-label">累计消费</text>
			</view>
			<view class="member-stat">
				<text class="stat-number">{{ memberStats.points }}</text>
				<text class="stat-label">积分</text>
			</view>
			<view class="member-stat">
				<text class="stat-number">{{ memberStats.coupons }}</text>
				<text class="stat-label">优惠券</text>
			</view>
		</view>

		<view class="bottom-area">
			<button class="primary-btn" @tap="handleOrderNow">点餐</button>
		</view>
	</view>
</template>

<script>
	import { get } from '@/utils/request.js'

	export default {
		data() {
			return {
				tableId: null,
				tableToken: null,
				tableCode: '',
				customerName: '神秘顾客',
				memberInfo: null,
				memberStats: {
					totalConsumption: 0,
					points: 0,
					coupons: 0
				}
			}
		},
		onShow() {
			// 页面重新可见时刷新会员概览，避免从其他页返回后数据过期
			this.loadMemberInfo()
			this.loadMemberOverview()
		},
		onLoad(query) {
			// 桌位信息优先来自扫码/URL参数，其次来自本地缓存；两者都没有则要求重新扫码
			if (query && query.tableId) {
				this.tableId = query.tableId
				this.tableToken = query.tableToken || null
				this.tableCode = query.tableCode || ''
			} else {
				try {
					const savedTableId = uni.getStorageSync('tableId')
					const savedTableToken = uni.getStorageSync('tableToken')
					const savedTableCode = uni.getStorageSync('tableCode')
					if (savedTableId) {
						this.tableId = savedTableId
						this.tableToken = savedTableToken || null
						this.tableCode = savedTableCode || ''
					}
				} catch (e) {
					console.error('读取桌位信息失败:', e)
				}
			}

			// 缺少关键桌位凭证则不允许继续
			if (!this.tableId || !this.tableToken) {
				uni.showToast({
					title: '缺少桌位信息，请扫码入座',
					icon: 'none'
				})
				setTimeout(() => {
					uni.navigateBack({ delta: 1 })
				}, 1200)
				return
			}

			// 保存桌位信息到本地存储（菜单页、结账页会用到）
			try {
				uni.setStorageSync('tableId', this.tableId)
				uni.setStorageSync('tableToken', this.tableToken)
				uni.setStorageSync('tableCode', this.tableCode)
			} catch (e) {
				console.error('保存桌位信息失败:', e)
			}
			
			// 加载会员信息
			this.loadMemberInfo()
			this.loadMemberOverview()
		},
		computed: {
			tableDisplayName() {
				if (this.tableCode) return this.tableCode
				if (this.tableId) return `桌位${this.tableId}`
				return '未识别桌位'
			}
		},
		methods: {
			loadMemberInfo() {
				try {
					const info = uni.getStorageSync('memberInfo')
					if (info) {
						this.memberInfo = info
						this.customerName = info.name || info.phone || '神秘顾客'
					} else {
						this.memberInfo = null
						this.memberStats = {
							totalConsumption: 0,
							points: 0,
							coupons: 0
						}
					}
				} catch (e) {
					console.error('加载会员信息失败:', e)
				}
			},
			/**
			 * 未登录时引导去登录/注册，并在登录成功后直接回到“点餐菜单页”
			 */
			ensureMemberThenGoMenu() {
				// 优先从本地读取，确保是最新状态（用户从 auth 页返回/跳转后会写入）
				let info = null
				try {
					info = uni.getStorageSync('memberInfo')
				} catch (e) {
					console.error('读取 memberInfo 失败:', e)
				}

				if (info && info.memberId) {
					uni.navigateTo({
						url: `/pages/ordering/menu?tableId=${encodeURIComponent(this.tableId)}&tableToken=${encodeURIComponent(this.tableToken)}&tableCode=${encodeURIComponent(this.tableCode || '')}`
					})
					return
				}

				// 登录成功后要去的下一步
				const nextUrl = `/pages/ordering/menu?tableId=${encodeURIComponent(this.tableId)}&tableToken=${encodeURIComponent(this.tableToken)}&tableCode=${encodeURIComponent(this.tableCode || '')}`
				uni.navigateTo({
					url: `/pages/member/auth?from=orderingEntry&next=${encodeURIComponent(nextUrl)}`
				})
			},
			async loadMemberOverview() {
				if (!this.memberInfo || !this.memberInfo.memberId) return
				try {
					const overview = await get(`/api/member/overview/${this.memberInfo.memberId}`, {}, {
						showLoading: false,
						silentError: true
					})
					if (overview) {
						const couponStats = overview.couponStats || {}
						this.memberStats = {
							totalConsumption: overview.member?.totalConsumption || 0,
							points: overview.member?.points || 0,
							// 兼容后端两种字段命名：unusedCount / unused
							coupons: Number(couponStats.unusedCount ?? couponStats.unused ?? 0)
						}
					}
				} catch (e) {
					console.warn('加载会员概览失败:', e?.message || e)
				}
			},
			handleOrderNow() {
				// 检查是否有桌位信息
				if (!this.tableId || !this.tableToken) {
					uni.showToast({
						title: '缺少桌位信息，请重新扫码',
						icon: 'none'
					})
					return
				}

				// 先确保用户登录/注册；登录成功后直接进入点餐菜单页
				this.ensureMemberThenGoMenu()
			}
		}
	}
</script>

<style>
	.page {
		min-height: 100vh;
		background-color: #F7F5F2;
		padding: 32rpx 24rpx 120rpx;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
	}

	.card {
		background-color: #FFFFFF;
		border-radius: 24rpx;
		box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.04);
		padding: 24rpx 28rpx;
		box-sizing: border-box;
	}

	.table-card {
		margin-bottom: 24rpx;
	}

	.restaurant-name {
		font-size: 36rpx;
		font-weight: 600;
		color: #333333;
		margin-bottom: 16rpx;
		text-align: center;
	}

	.table-label {
		font-size: 24rpx;
		color: #999999;
		text-align: center;
	}

	.table-name {
		font-size: 30rpx;
		color: #333333;
		margin-top: 8rpx;
		text-align: center;
	}

	.welcome-card {
		margin-bottom: 24rpx;
	}

	.welcome-title {
		font-size: 30rpx;
		color: #333333;
		margin-bottom: 8rpx;
	}

	.welcome-subtitle {
		font-size: 24rpx;
		color: #999999;
	}

	.member-summary {
		background-color: #FFFFFF;
		border-radius: 24rpx;
		padding: 20rpx 28rpx;
		margin-bottom: 40rpx;
		display: flex;
		justify-content: space-around;
	}

	.member-stat {
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.stat-number {
		font-size: 28rpx;
		color: #333333;
		margin-bottom: 4rpx;
	}

	.stat-label {
		font-size: 22rpx;
		color: #999999;
	}

	.bottom-area {
		margin-top: auto;
	}

	.primary-btn {
		width: 100%;
		height: 88rpx;
		line-height: 88rpx;
		border-radius: 999rpx;
		background-color: #C8A057;
		color: #FFFFFF;
		font-size: 32rpx;
	}
</style>

