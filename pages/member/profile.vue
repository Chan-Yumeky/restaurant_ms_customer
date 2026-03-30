<template>
	<view class="page">
		<view class="card member-card">
			<view class="member-left">
				<view class="member-name">{{ memberDisplayName }}</view>
				<view class="member-tag">微信会员</view>
			</view>
		</view>

		<view class="card stats-card">
			<view class="stat-item" @tap="goCoupons">
				<text class="stat-number">{{ stats.coupons }}</text>
				<text class="stat-label">券</text>
			</view>
			<view class="stat-item">
				<text class="stat-number">{{ stats.balance }}</text>
				<text class="stat-label">累计消费</text>
			</view>
			<view class="stat-item">
				<text class="stat-number">{{ stats.points }}</text>
				<text class="stat-label">积分</text>
			</view>
		</view>

		<view class="card menu-card">
			<view class="menu-item" @tap="goCoupons">
				<text>我的优惠券</text>
				<text class="arrow">&gt;</text>
			</view>
			<view class="menu-item" @tap="goOrders">
				<text>全部订单</text>
				<text class="arrow">&gt;</text>
			</view>
			<view class="menu-item" @tap="goCasualReserve">
				<text>我的散客预订</text>
				<text class="arrow">&gt;</text>
			</view>
			<view class="menu-item" @tap="goBanquetReserve">
				<text>我的婚宴预订</text>
				<text class="arrow">&gt;</text>
			</view>
			<view class="menu-item" @tap="logout">
				<text>退出登录</text>
				<text class="arrow">&gt;</text>
			</view>
		</view>
	</view>
</template>

<script>
	import { get } from '@/utils/request.js'

	export default {
		data() {
			return {
				memberInfo: null,
				overview: null, // 会员概览数据
				loading: false,
				stats: {
					coupons: 0,
					balance: 0,
					points: 0
				}
			}
		},
		onShow() {
			this.loadMemberInfo()
			this.loadMemberOverview()
		},
		computed: {
			memberDisplayName() {
				if (!this.memberInfo || !this.memberInfo.phone) {
					return '神秘顾客'
				}
				const phone = this.memberInfo.phone
				if (phone.length === 11) {
					return phone.substr(0, 3) + '****' + phone.substr(7)
				}
				return this.memberInfo.name || this.memberInfo.phone
			}
		},
		watch: {
			// 监听概览数据变化，更新统计信息
			overview: {
				handler(newVal) {
					if (newVal) {
						const couponStats = newVal.couponStats || {}
						this.stats = {
							// 兼容后端两种字段命名：unusedCount / unused
							coupons: Number(couponStats.unusedCount ?? couponStats.unused ?? 0),
							balance: newVal.member?.totalConsumption || 0,
							points: newVal.member?.points || 0
						}
						// 同时更新本地存储的会员信息（同步最新数据）
						if (newVal.member) {
							const updatedMemberInfo = {
								memberId: newVal.member.id,
								phone: newVal.member.phone,
								name: newVal.member.name || '',
								points: newVal.member.points || 0,
								totalConsumption: newVal.member.totalConsumption || 0,
								orderCount: newVal.member.orderCount || 0
							}
							uni.setStorageSync('memberInfo', updatedMemberInfo)
							this.memberInfo = updatedMemberInfo
						}
					}
				},
				immediate: true
			}
		},
		methods: {
			/**
			 * 从本地存储加载会员信息
			 */
			loadMemberInfo() {
				try {
					const info = uni.getStorageSync('memberInfo')
					if (info) {
						this.memberInfo = info
					}
				} catch (e) {
					console.error('加载会员信息失败:', e)
				}
			},

			/**
			 * 加载会员概览信息
			 * 接口：GET /api/member/overview/{memberId}
			 */
			async loadMemberOverview() {
				// 如果没有会员信息，不加载
				if (!this.memberInfo || !this.memberInfo.memberId) {
					return
				}

				if (this.loading) return
				this.loading = true

				try {
					const overview = await get(`/api/member/overview/${this.memberInfo.memberId}`, {}, {
						showLoading: false // 不显示全局 loading，避免频繁刷新时闪烁
					})

					this.overview = overview
					console.log('会员概览数据:', overview)
				} catch (error) {
					console.error('加载会员概览失败:', error)
					// 如果接口失败，使用本地存储的数据作为兜底
					if (this.memberInfo) {
						this.stats = {
							coupons: 0,
							balance: this.memberInfo.totalConsumption || 0,
							points: this.memberInfo.points || 0
						}
					}
				} finally {
					this.loading = false
				}
			},

			/**
			 * 跳转到订单列表
			 */
			goOrders() {
				uni.navigateTo({ url: '/pages/order/list' })
			},
			goCoupons() {
				uni.navigateTo({ url: '/pages/member/coupon-list' })
			},

			/**
			 * 跳转到散客预订列表
			 */
			goCasualReserve() {
				uni.navigateTo({ url: '/pages/reserve/casual-list' })
			},

			/**
			 * 跳转到婚宴预订列表
			 */
			goBanquetReserve() {
				uni.navigateTo({ url: '/pages/reserve/banquet-list' })
			},

			/**
			 * 退出登录
			 */
			logout() {
				uni.showModal({
					title: '提示',
					content: '确定要退出登录吗？',
					success: (res) => {
						if (res.confirm) {
							uni.removeStorageSync('memberInfo')
							this.memberInfo = null
							this.overview = null
							this.stats = {
								coupons: 0,
								balance: 0,
								points: 0
							}
							uni.showToast({ title: '已退出', icon: 'none' })
						}
					}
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

	.card {
		background-color: #FFFFFF;
		border-radius: 24rpx;
		box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.04);
		margin-bottom: 16rpx;
	}

	.member-card {
		padding: 24rpx 28rpx;
	}

	.member-left {
		display: flex;
		flex-direction: column;
	}

	.member-name {
		font-size: 30rpx;
		color: #333333;
		margin-bottom: 8rpx;
	}

	.member-tag {
		display: inline-block;
		font-size: 22rpx;
		color: #FFFFFF;
		background-color: #C8A057;
		padding: 6rpx 16rpx;
		border-radius: 999rpx;
	}

	.stats-card {
		padding: 18rpx 28rpx;
		display: flex;
		justify-content: space-around;
	}

	.stat-item {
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

	.menu-card {
		padding: 8rpx 0;
	}

	.menu-item {
		padding: 20rpx 28rpx;
		display: flex;
		justify-content: space-between;
		align-items: center;
		font-size: 26rpx;
		color: #333333;
		border-bottom-width: 1rpx;
		border-bottom-style: solid;
		border-bottom-color: #F0F0F0;
	}

	.menu-item:last-child {
		border-bottom-width: 0;
	}

	.arrow {
		color: #BBBBBB;
	}
</style>

