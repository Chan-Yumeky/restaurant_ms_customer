<template>
	<view class="page">
		<view class="header">
			<view class="title">我的婚宴预订</view>
			<view class="subtitle">查看您的所有婚宴预订记录</view>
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
					<text class="label">预计桌数</text>
					<text>{{ item.reservedTables }} 桌</text>
				</view>
				<view class="row" v-if="item.remark">
					<text class="label">备注</text>
					<text class="remark">{{ item.remark }}</text>
				</view>
			</view>
		</scroll-view>

		<view class="empty" v-if="!loading && items.length === 0">
			<text class="empty-text">暂无婚宴预订记录</text>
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
			this.loadBookings()
		},
		methods: {
			loadMemberInfo() {
				try {
					this.memberInfo = uni.getStorageSync('memberInfo')
				} catch (e) {
					console.error('加载会员信息失败:', e)
				}
			},

			// 加载我的婚宴预订列表
			// 优先按 memberId 查询，再回退到按手机号查询
			async loadBookings() {
				if (this.loading) return
				this.loading = true

				let bookings = []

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
					if (this.memberInfo.memberId) {
						try {
							bookings = await get(`/api/banquet/booking/my/by-member/${this.memberInfo.memberId}`, {}, {
								showLoading: true
							})
						} catch (e) {
							console.warn('按会员ID查询婚宴预订失败，将回退到按手机号查询:', e)
						}
					}

					if ((!Array.isArray(bookings) || bookings.length === 0) && this.memberInfo.phone) {
						bookings = await get('/api/banquet/booking/my', { phone: this.memberInfo.phone }, {
							showLoading: !bookings || bookings.length === 0
						})
					}

					if (Array.isArray(bookings)) {
						this.items = bookings.map(item => ({
							id: item.id,
							date: item.bookingDate,
							timeSlot: item.timeSlot,
							timeSlotLabel: this.getTimeSlotLabel(item.timeSlot),
							venueName: item.venueName || '未分配',
							venueId: item.venueId,
							reservedTables: item.reservedTables || 0,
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
					console.error('加载婚宴预订列表失败:', error)
					this.items = []
				} finally {
					this.loading = false
				}
			},

			getTimeSlotLabel(timeSlot) {
				const map = {
					'MORNING': '上午',
					'AFTERNOON': '下午',
					'EVENING': '晚上'
				}
				return map[timeSlot] || timeSlot
			},

			getStatusText(status) {
				const map = {
					'PENDING': '待审批',
					'APPROVED': '已通过',
					'REJECTED': '已拒绝',
					'CANCELLED': '已取消'
				}
				return map[status] || status
			},

			goDetail(item) {
				const payload = encodeURIComponent(JSON.stringify(item))
				uni.navigateTo({
					url: `/pages/reserve/banquet-detail?id=${item.id}&data=${payload}`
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

