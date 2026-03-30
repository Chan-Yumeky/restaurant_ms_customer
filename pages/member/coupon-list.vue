<template>
	<view class="page">
		<view class="filter-row">
			<view
				v-for="item in statusTabs"
				:key="item.value"
				class="filter-item"
				:class="{ active: statusFilter === item.value }"
				@tap="changeStatus(item.value)"
			>
				{{ item.label }}
			</view>
		</view>

		<scroll-view class="list" scroll-y="true">
			<view v-if="coupons.length === 0" class="empty">暂无优惠券</view>
			<view v-for="coupon in coupons" :key="coupon.id" class="coupon-card" :class="coupon.statusClass">
				<view class="coupon-title">{{ coupon.name || '优惠券' }}</view>
				<view class="coupon-main">
					<text v-if="coupon.amount > 0" class="value">¥{{ coupon.amount.toFixed(2) }}</text>
					<text v-else-if="coupon.discount > 0" class="value">{{ (coupon.discount * 10).toFixed(1) }} 折</text>
					<text v-else class="value">券</text>
					<text class="type">{{ coupon.typeText }}</text>
				</view>
				<view class="coupon-desc">
					<text>门槛：{{ coupon.minAmount > 0 ? `满¥${coupon.minAmount.toFixed(2)}可用` : '无门槛' }}</text>
					<text>有效期至：{{ coupon.expireDateText }}</text>
				</view>
				<view class="coupon-status">{{ coupon.statusText }}</view>
			</view>
		</scroll-view>
	</view>
</template>

<script>
import { get } from '@/utils/request.js'

export default {
	data() {
		return {
			memberInfo: null,
			coupons: [],
			loading: false,
			statusFilter: 'UNUSED',
			statusTabs: [
				{ label: '未使用', value: 'UNUSED' },
				{ label: '已使用', value: 'USED' },
				{ label: '已过期', value: 'EXPIRED' },
				{ label: '全部', value: '' }
			]
		}
	},
	onShow() {
		this.loadMemberInfo()
		this.loadCoupons()
	},
	methods: {
		loadMemberInfo() {
			try {
				this.memberInfo = uni.getStorageSync('memberInfo') || null
			} catch (e) {
				this.memberInfo = null
			}
		},
		changeStatus(status) {
			if (this.statusFilter === status) return
			this.statusFilter = status
			this.loadCoupons()
		},
		mapCoupon(item) {
			const status = String(item?.status || '').toUpperCase()
			const type = String(item?.type || '').toUpperCase()
			const amount = Number(item?.amount || 0)
			const discount = Number(item?.discount || 0)
			const minAmount = Number(item?.minAmount || 0)
			const expireDate = item?.expireDate || item?.expire_date || ''
			const statusMap = {
				UNUSED: '未使用',
				USED: '已使用',
				EXPIRED: '已过期'
			}
			const typeMap = {
				BIRTHDAY: '生日券',
				BANQUET: '宴会券',
				STOCK: '特价券'
			}
			const classMap = {
				UNUSED: 'status-unused',
				USED: 'status-used',
				EXPIRED: 'status-expired'
			}
			return {
				id: item?.id || item?.couponId,
				name: item?.name || '',
				amount: Number.isNaN(amount) ? 0 : amount,
				discount: Number.isNaN(discount) ? 0 : discount,
				minAmount: Number.isNaN(minAmount) ? 0 : minAmount,
				statusText: statusMap[status] || (status || '未知'),
				statusClass: classMap[status] || '',
				typeText: typeMap[type] || (type || '优惠券'),
				expireDateText: expireDate ? String(expireDate).substring(0, 10) : '-'
			}
		},
		async loadCoupons() {
			if (!this.memberInfo || !this.memberInfo.memberId) {
				uni.showToast({ title: '请先登录会员', icon: 'none' })
				this.coupons = []
				return
			}
			if (this.loading) return
			this.loading = true
			try {
				const query = this.statusFilter ? { status: this.statusFilter } : {}
				const list = await get(`/api/member/coupon/member/${this.memberInfo.memberId}`, query, {
					showLoading: false,
					silentError: true
				})
				this.coupons = (Array.isArray(list) ? list : []).map(this.mapCoupon)
			} catch (e) {
				this.coupons = []
			} finally {
				this.loading = false
			}
		}
	}
}
</script>

<style>
.page {
	min-height: 100vh;
	background: #F7F5F2;
	padding: 24rpx;
	box-sizing: border-box;
}

.filter-row {
	display: flex;
	background: #FFFFFF;
	border-radius: 18rpx;
	padding: 8rpx;
	margin-bottom: 16rpx;
}

.filter-item {
	flex: 1;
	text-align: center;
	font-size: 24rpx;
	color: #777777;
	padding: 12rpx 0;
	border-radius: 14rpx;
}

.filter-item.active {
	background: #F3E7CF;
	color: #6F5630;
	font-weight: 600;
}

.list {
	max-height: calc(100vh - 120rpx);
}

.empty {
	text-align: center;
	color: #999999;
	font-size: 24rpx;
	padding-top: 80rpx;
}

.coupon-card {
	background: #FFFFFF;
	border-radius: 20rpx;
	padding: 20rpx 24rpx;
	margin-bottom: 14rpx;
}

.coupon-title {
	font-size: 28rpx;
	color: #333333;
	font-weight: 600;
}

.coupon-main {
	margin-top: 10rpx;
	display: flex;
	align-items: baseline;
	gap: 12rpx;
}

.value {
	font-size: 40rpx;
	color: #C48E3D;
	font-weight: 700;
}

.type {
	font-size: 22rpx;
	color: #8C7A59;
}

.coupon-desc {
	margin-top: 10rpx;
	display: flex;
	justify-content: space-between;
	font-size: 22rpx;
	color: #888888;
}

.coupon-status {
	margin-top: 8rpx;
	font-size: 22rpx;
	text-align: right;
}

.status-unused .coupon-status {
	color: #3A8C4A;
}

.status-used .coupon-status,
.status-expired .coupon-status {
	color: #9A9A9A;
}
</style>
