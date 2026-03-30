<template>
	<view class="page">
		<view class="header">
			<view class="title">我的桌位预订</view>
			<view class="subtitle">查看您的所有桌位预订记录</view>
		</view>

		<scroll-view class="list" scroll-y="true" v-if="!loading && items.length > 0">
			<view class="reserve-card" v-for="item in items" :key="item.id" @tap="goDetail(item)">
				<view class="row header-row">
					<text class="date-time">{{ item.date }} {{ item.timeSlotLabel }}</text>
					<text :class="['status', 'status-' + item.status]">{{ item.statusText }}</text>
				</view>
				<view class="row">
					<text class="label">场地</text>
					<text>{{ item.venueName || '未分配' }}</text>
				</view>
				<view class="row">
					<text class="label">人数</text>
					<text>{{ item.guestCount }}人</text>
				</view>
				<view class="row" v-if="item.tableCode">
					<text class="label">桌位</text>
					<text>{{ item.tableCode }}</text>
				</view>
				<view class="row" v-if="item.remark">
					<text class="label">备注</text>
					<text class="remark">{{ item.remark }}</text>
				</view>
			</view>
		</scroll-view>

		<view class="empty" v-if="!loading && items.length === 0">
			<text class="empty-text">暂无预订记录</text>
		</view>

		<view class="loading" v-if="loading">
			<text class="loading-text">加载中...</text>
		</view>
	</view>
</template>

<script>
	import { get } from '@/utils/request.js'

	export default {
		data() {
			return {
				memberInfo: null,
				items: [],
				loading: false
			}
		},
		onShow() {
			this.loadMemberInfo()
			this.loadReservations()
		},
		methods: {
			/**
			 * 加载会员信息
			 */
			loadMemberInfo() {
				try {
					this.memberInfo = uni.getStorageSync('memberInfo')
				} catch (e) {
					console.error('加载会员信息失败:', e)
				}
			},

			/**
			 * 加载预订列表
			 * 说明：
			 * - 优先使用会员ID查询（如果后端已绑定 memberId）
			 * - 如果按 memberId 查询为空，则回退到按手机号查询，避免查不到记录
			 */
			async loadReservations() {
				if (this.loading) return
				this.loading = true

				let reservations = []

				// 必须先有会员信息
				if (!this.memberInfo || (!this.memberInfo.memberId && !this.memberInfo.phone)) {
					uni.showToast({
						title: '请先登录',
						icon: 'none',
						duration: 2000
					})
					this.items = []
					this.loading = false
					return
				}

				try {
					// 1. 如果有 memberId，优先按 memberId 查询
					if (this.memberInfo.memberId) {
						try {
							reservations = await get(`/api/banquet/casual/reserve/my/by-member/${this.memberInfo.memberId}`, {}, {
								showLoading: true
							})
						} catch (e) {
							console.warn('按会员ID查询散客预订失败，将回退到按手机号查询:', e)
						}
					}

					// 2. 如果按 memberId 查询没有结果且有手机号，再按手机号查询一遍（兼容未绑定 memberId 的记录）
					if ((!Array.isArray(reservations) || reservations.length === 0) && this.memberInfo.phone) {
						reservations = await get('/api/banquet/casual/reserve/my', { phone: this.memberInfo.phone }, {
							showLoading: !reservations || reservations.length === 0
						})
					}

					if (Array.isArray(reservations)) {
						this.items = reservations.map(item => ({
							id: item.id,
							date: item.bookingDate,
							timeSlot: item.timeSlot,
							timeSlotLabel: this.getTimeSlotLabel(item.timeSlot),
							venueName: item.venueName || '未分配',
							venueId: item.venueId,
							tableId: item.tableId,
							tableCode: item.tableCode || null,
							guestCount: item.guestCount,
							status: item.status,
							statusText: this.getStatusText(item.status),
							remark: item.remark || '',
							customerName: item.customerName,
							customerPhone: item.customerPhone,
							createdAt: item.createdAt,
							updatedAt: item.updatedAt
						}))
					} else {
						this.items = []
					}
				} catch (error) {
					console.error('加载预订列表失败:', error)
					this.items = []
				} finally {
					this.loading = false
				}
			},

			/**
			 * 获取时段标签
			 */
			getTimeSlotLabel(timeSlot) {
				const map = {
					'MORNING': '上午',
					'AFTERNOON': '下午',
					'EVENING': '晚上'
				}
				return map[timeSlot] || timeSlot
			},

			/**
			 * 获取状态文本
			 */
			getStatusText(status) {
				const map = {
					'PENDING': '待审批',
					'APPROVED': '已通过',
					'REJECTED': '已拒绝',
					'CANCELLED': '已取消'
				}
				return map[status] || status
			},

			/**
			 * 跳转到详情页
			 */
			goDetail(item) {
				// 为了避免依赖后端详情接口，这里直接将当前记录完整信息通过参数传给详情页
				const payload = encodeURIComponent(JSON.stringify(item))
				uni.navigateTo({
					url: `/pages/reserve/casual-detail?id=${item.id}&data=${payload}`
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

	.reserve-card {
		background-color: #FFFFFF;
		border-radius: 24rpx;
		padding: 20rpx 24rpx;
		box-sizing: border-box;
		margin-bottom: 16rpx;
		font-size: 24rpx;
		color: #555555;
	}

	.row {
		display: flex;
		justify-content: space-between;
		margin-bottom: 4rpx;
	}

	.header-row {
		margin-bottom: 12rpx;
		padding-bottom: 12rpx;
		border-bottom-width: 1rpx;
		border-bottom-style: solid;
		border-bottom-color: #F0F0F0;
	}

	.date-time {
		font-size: 28rpx;
		color: #333333;
		font-weight: 600;
	}

	.status {
		font-size: 24rpx;
		padding: 4rpx 12rpx;
		border-radius: 4rpx;
	}

	.status-PENDING {
		color: #FF9500;
		background-color: #FFF4E6;
	}

	.status-APPROVED {
		color: #52C41A;
		background-color: #F6FFED;
	}

	.status-REJECTED {
		color: #FF4D4F;
		background-color: #FFF1F0;
	}

	.status-CANCELLED {
		color: #999999;
		background-color: #F5F5F5;
	}

	.label {
		color: #999999;
	}

	.remark {
		color: #666666;
		flex: 1;
		text-align: right;
	}

	.empty {
		display: flex;
		justify-content: center;
		align-items: center;
		padding: 100rpx 0;
	}

	.empty-text {
		font-size: 28rpx;
		color: #999999;
	}

	.loading {
		display: flex;
		justify-content: center;
		align-items: center;
		padding: 100rpx 0;
	}

	.loading-text {
		font-size: 28rpx;
		color: #999999;
	}
</style>

