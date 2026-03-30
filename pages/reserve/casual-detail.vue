<template>
	<view class="page">
		<view class="card" v-if="reservation">
			<view class="card-title">预订信息</view>
			<view class="row">
				<text class="label">预订日期</text>
				<text class="value">{{ reservation.date }} {{ reservation.timeSlotLabel }}</text>
			</view>
			<view class="row">
				<text class="label">场地</text>
				<text class="value">{{ reservation.venueName || '未分配' }}</text>
			</view>
			<view class="row">
				<text class="label">人数</text>
				<text class="value">{{ reservation.guestCount }}人</text>
			</view>
			<view class="row" v-if="reservation.tableCode">
				<text class="label">桌位</text>
				<text class="value">{{ reservation.tableCode }}</text>
			</view>
			<view class="row">
				<text class="label">状态</text>
				<text :class="['status', 'status-' + reservation.status]">{{ reservation.statusText }}</text>
			</view>
			<view class="row" v-if="reservation.remark">
				<text class="label">备注</text>
				<text class="value remark">{{ reservation.remark }}</text>
			</view>
			<view class="row">
				<text class="label">联系人</text>
				<text class="value">{{ reservation.customerName }}</text>
			</view>
			<view class="row">
				<text class="label">联系电话</text>
				<text class="value">{{ reservation.customerPhone }}</text>
			</view>
			<view class="row">
				<text class="label">创建时间</text>
				<text class="value">{{ reservation.createdAtFormatted }}</text>
			</view>
		</view>

		<view class="footer" v-if="reservation && canCancel">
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
				reservationId: null,
				reservation: null,
				loading: false,
				cancelling: false
			}
		},
		computed: {
			canCancel() {
				// 只有 PENDING 和 APPROVED 状态的预订可以取消
				return this.reservation && 
					(this.reservation.status === 'PENDING' || this.reservation.status === 'APPROVED')
			}
		},
		onLoad(query) {
			this.reservationId = query.id

			// 优先使用列表页传递过来的完整数据，避免依赖后端详情接口
			if (query && query.data) {
				try {
					const parsed = JSON.parse(decodeURIComponent(query.data))
					this.reservation = parsed
				} catch (e) {
					console.error('解析预订详情参数失败:', e)
				}
			}

			// 如果没有从参数中拿到 reservation，再尝试按ID加载详情（预留给后端将来补充详情接口）
			if (!this.reservation && this.reservationId) {
				this.loadDetail()
			} else if (!this.reservationId) {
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
			/**
			 * 加载预订详情
			 * 注意：如果后端没有详情接口，可以从列表页传递数据过来
			 */
			async loadDetail() {
				if (this.loading) return
				this.loading = true

				try {
					// 尝试调用详情接口（如果后端已提供）
					const detail = await get(`/api/banquet/casual/reserve/${this.reservationId}`, {}, {
						showLoading: false,
						silentError: true
					})
					if (detail) {
						this.reservation = this.formatReservation(detail)
					}
				} catch (error) {
					console.error('加载详情失败:', error)
					// 如果详情接口不可用且之前已经通过参数拿到了 reservation，就保持现有展示，不再强制返回
					if (!this.reservation) {
						uni.showToast({
							title: '详情加载失败',
							icon: 'none'
						})
					}
				} finally {
					this.loading = false
				}
			},

			/**
			 * 格式化预订数据
			 */
			formatReservation(data) {
				return {
					id: data.id,
					date: data.bookingDate,
					timeSlot: data.timeSlot,
					timeSlotLabel: this.getTimeSlotLabel(data.timeSlot),
					venueName: data.venueName || '未分配',
					venueId: data.venueId,
					tableId: data.tableId,
					tableCode: data.tableCode || null,
					guestCount: data.guestCount,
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
			 * 格式化日期时间
			 */
			formatDateTime(dateTimeString) {
				if (!dateTimeString) return ''
				return dateTimeString.replace('T', ' ').substring(0, 16)
			},

			/**
			 * 取消预订
			 * 接口：POST /api/banquet/casual/reserve/{reserveId}/cancel
			 */
			async handleCancel() {
				uni.showModal({
					title: '提示',
					content: '确定要取消此预订吗？',
					success: async (res) => {
						if (res.confirm) {
							if (this.cancelling) return
							this.cancelling = true

							try {
								await post(`/api/banquet/casual/reserve/${this.reservationId}/cancel`, {}, {
									showLoading: true
								})

								uni.showToast({
									title: '取消成功',
									icon: 'success'
								})

								// 刷新详情
								setTimeout(() => {
									this.loadDetail()
								}, 1000)
							} catch (error) {
								console.error('取消预订失败:', error)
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

