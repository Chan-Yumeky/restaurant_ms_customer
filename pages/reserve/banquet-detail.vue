<template>
	<view class="page">
		<view class="card" v-if="booking">
			<view class="card-title">婚宴预订信息</view>
			<view class="row">
				<text class="label">婚宴日期</text>
				<text class="value">{{ booking.date }} {{ booking.timeSlotLabel }}</text>
			</view>
			<view class="row">
				<text class="label">场地</text>
				<text class="value">{{ booking.venueName || '未分配' }}</text>
			</view>
			<view class="row">
				<text class="label">预计桌数</text>
				<text class="value">{{ booking.reservedTables }} 桌</text>
			</view>
			<view class="row">
				<text class="label">状态</text>
				<text :class="['status', 'status-' + booking.status]">{{ booking.statusText }}</text>
			</view>
			<view class="row" v-if="booking.remark">
				<text class="label">备注</text>
				<text class="value remark">{{ booking.remark }}</text>
			</view>
			<view class="row">
				<text class="label">联系人</text>
				<text class="value">{{ booking.customerName }}</text>
			</view>
			<view class="row">
				<text class="label">联系电话</text>
				<text class="value">{{ booking.customerPhone }}</text>
			</view>
			<view class="row">
				<text class="label">创建时间</text>
				<text class="value">{{ booking.createdAtFormatted }}</text>
			</view>
		</view>

		<view class="footer" v-if="booking && canCancel">
			<button class="cancel-btn" @tap="handleCancel" :disabled="cancelling">
				{{ cancelling ? '取消中...' : '取消预订' }}
			</button>
		</view>

		<view class="loading" v-if="loading">
			<text class="loading-text">加载中...</text>
		</view>
	</view>
</template>

<script>
	import { get, post } from '@/utils/request.js'

	export default {
		data() {
			return {
				bookingId: null,
				booking: null,
				loading: false,
				cancelling: false
			}
		},
		computed: {
			// 允许取消的状态
			canCancel() {
				return this.booking &&
					(this.booking.status === 'PENDING' || this.booking.status === 'APPROVED')
			}
		},
		onLoad(query) {
			this.bookingId = query.id

			// 优先使用列表页传来的完整数据
			if (query && query.data) {
				try {
					const parsed = JSON.parse(decodeURIComponent(query.data))
					this.booking = parsed
				} catch (e) {
					console.error('解析婚宴预订详情参数失败:', e)
				}
			}

			// 如果没有 booking 数据，再按 ID 调详情接口
			if (!this.booking && this.bookingId) {
				this.loadDetail()
			} else if (!this.bookingId) {
				uni.showToast({
					title: '缺少预订ID',
					icon: 'none'
				})
				setTimeout(() => {
					uni.navigateBack()
				}, 1500)
			}
		},
		methods: {
			// 查询单条婚宴预订详情：GET /api/banquet/booking/{bookingId}
			async loadDetail() {
				if (this.loading) return
				this.loading = true

				try {
					const detail = await get(`/api/banquet/booking/${this.bookingId}`, {}, {
						showLoading: false,
						silentError: true
					})
					if (detail) {
						this.booking = this.formatBooking(detail)
					}
				} catch (error) {
					console.error('加载婚宴预订详情失败:', error)
					if (!this.booking) {
						uni.showToast({
							title: '详情加载失败',
							icon: 'none'
						})
					}
				} finally {
					this.loading = false
				}
			},

			formatBooking(data) {
				return {
					id: data.id,
					date: data.bookingDate,
					timeSlot: data.timeSlot,
					timeSlotLabel: this.getTimeSlotLabel(data.timeSlot),
					venueName: data.venueName || '未分配',
					venueId: data.venueId,
					reservedTables: data.reservedTables || 0,
					status: data.status,
					statusText: this.getStatusText(data.status),
					remark: data.remark || '',
					customerName: data.customerName,
					customerPhone: data.customerPhone,
					createdAt: data.createdAt,
					createdAtFormatted: this.formatDateTime(data.createdAt),
					updatedAt: data.updatedAt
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

			formatDateTime(dateTimeString) {
				if (!dateTimeString) return ''
				return dateTimeString.replace('T', ' ').substring(0, 16)
			},

			// 取消婚宴预订：POST /api/banquet/booking/{bookingId}/cancel
			async handleCancel() {
				uni.showModal({
					title: '提示',
					content: '确定要取消此婚宴预订吗？',
					success: async (res) => {
						if (res.confirm) {
							if (this.cancelling) return
							this.cancelling = true

							try {
								await post(`/api/banquet/booking/${this.bookingId}/cancel`, {}, {
									showLoading: true
								})

								uni.showToast({
									title: '取消成功',
									icon: 'success'
								})

								// 重新拉取详情，刷新最新状态
								setTimeout(() => {
									this.loadDetail()
								}, 1000)
							} catch (error) {
								console.error('取消婚宴预订失败:', error)
							} finally {
								this.cancelling = false
							}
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
		padding: 20rpx 24rpx;
		box-sizing: border-box;
	}

	.card-title {
		font-size: 28rpx;
		color: #333333;
		margin-bottom: 12rpx;
	}

	.row {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		font-size: 26rpx;
		padding: 16rpx 0;
		border-bottom-width: 1rpx;
		border-bottom-style: solid;
		border-bottom-color: #F0F0F0;
	}

	.row:last-child {
		border-bottom-width: 0;
	}

	.label {
		color: #999999;
		min-width: 140rpx;
	}

	.value {
		color: #333333;
		flex: 1;
		text-align: right;
	}

	.value.remark {
		text-align: right;
		word-break: break-all;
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

	.footer {
		margin-top: 24rpx;
		padding-top: 24rpx;
	}

	.cancel-btn {
		width: 100%;
		height: 80rpx;
		line-height: 80rpx;
		border-radius: 999rpx;
		background-color: #FFFFFF;
		color: #FF4D4F;
		border: 1rpx solid #FF4D4F;
		font-size: 28rpx;
	}

	.cancel-btn:disabled {
		opacity: 0.6;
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

