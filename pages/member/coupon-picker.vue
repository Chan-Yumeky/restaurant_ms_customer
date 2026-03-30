<template>
	<view class="page">
		<view class="top-tip">请选择本次支付要使用的优惠券</view>

		<view class="card option-card" :class="{ active: !selectedCouponId }" @tap="selectNone">
			<view class="option-title">不使用优惠券</view>
		</view>

		<scroll-view class="list" scroll-y="true">
			<view v-if="coupons.length === 0" class="empty">暂无可用优惠券</view>
			<view
				v-for="coupon in coupons"
				:key="coupon.id"
				class="card coupon-card"
				:class="{ active: selectedCouponId === coupon.id, disabled: !coupon.eligible }"
				@tap="selectCoupon(coupon)"
			>
				<view class="name">{{ coupon.name }}</view>
				<view class="value-row">
					<text v-if="coupon.amount > 0" class="value">-¥{{ coupon.amount.toFixed(2) }}</text>
					<text v-else-if="coupon.discount > 0" class="value">{{ (coupon.discount * 10).toFixed(1) }} 折</text>
					<text v-else class="value">优惠券</text>
					<text class="desc">{{ coupon.minAmount > 0 ? `满¥${coupon.minAmount.toFixed(2)}可用` : '无门槛' }}</text>
				</view>
				<view class="meta">
					<text>有效期至：{{ coupon.expireDateText }}</text>
					<text :class="{ warn: !coupon.eligible }">{{ coupon.eligible ? '可使用' : '金额未达门槛' }}</text>
				</view>
			</view>
		</scroll-view>
	</view>
</template>

<script>
import { get } from '@/utils/request.js'

const PICKED_COUPON_STORAGE_KEY = 'checkoutPickedCoupon'

export default {
	data() {
		return {
			memberInfo: null,
			orderAmount: 0,
			selectedCouponId: null,
			coupons: []
		}
	},
	onLoad(query) {
		this.orderAmount = Number(query?.amount || 0)
		this.selectedCouponId = query?.selectedCouponId ? Number(query.selectedCouponId) : null
		try {
			this.memberInfo = uni.getStorageSync('memberInfo') || null
		} catch (e) {
			this.memberInfo = null
		}
		this.loadCoupons()
	},
	methods: {
		async loadCoupons() {
			if (!this.memberInfo || !this.memberInfo.memberId) {
				this.coupons = []
				return
			}
			try {
				const list = await get(`/api/member/coupon/member/${this.memberInfo.memberId}`, { status: 'UNUSED' }, {
					showLoading: true,
					silentError: true
				})
				this.coupons = (Array.isArray(list) ? list : []).map(item => {
					const amount = Number(item?.amount || 0)
					const discount = Number(item?.discount || 0)
					const minAmount = Number(item?.minAmount || 0)
					return {
						id: Number(item?.id || item?.couponId),
						name: item?.name || '优惠券',
						amount: Number.isNaN(amount) ? 0 : amount,
						discount: Number.isNaN(discount) ? 0 : discount,
						minAmount: Number.isNaN(minAmount) ? 0 : minAmount,
						expireDateText: item?.expireDate ? String(item.expireDate).substring(0, 10) : '-',
						eligible: Number.isNaN(minAmount) ? true : this.orderAmount >= minAmount
					}
				}).filter(c => c.id)
			} catch (e) {
				this.coupons = []
			}
		},
		selectNone() {
			this.selectedCouponId = null
			this.commitAndBack()
		},
		selectCoupon(coupon) {
			if (!coupon || !coupon.id) return
			if (!coupon.eligible) {
				uni.showToast({
					title: '订单金额未达优惠券门槛',
					icon: 'none'
				})
				return
			}
			this.selectedCouponId = coupon.id
			this.commitAndBack()
		},
		commitAndBack() {
			try {
				uni.setStorageSync(PICKED_COUPON_STORAGE_KEY, {
					couponId: this.selectedCouponId || null,
					ts: Date.now()
				})
			} catch (e) {}
			uni.navigateBack()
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

.top-tip {
	font-size: 24rpx;
	color: #888888;
	margin-bottom: 14rpx;
}

.list {
	max-height: calc(100vh - 180rpx);
}

.card {
	background: #FFFFFF;
	border-radius: 20rpx;
	padding: 20rpx 24rpx;
	margin-bottom: 14rpx;
	border: 1rpx solid transparent;
}

.option-card.active,
.coupon-card.active {
	border-color: #C8A057;
	box-shadow: 0 8rpx 20rpx rgba(200, 160, 87, 0.12);
}

.coupon-card.disabled {
	opacity: 0.7;
}

.option-title {
	font-size: 28rpx;
	color: #333333;
}

.name {
	font-size: 28rpx;
	font-weight: 600;
	color: #333333;
}

.value-row {
	margin-top: 10rpx;
	display: flex;
	align-items: baseline;
	gap: 12rpx;
}

.value {
	font-size: 36rpx;
	font-weight: 700;
	color: #C49548;
}

.desc {
	font-size: 22rpx;
	color: #888888;
}

.meta {
	margin-top: 10rpx;
	display: flex;
	justify-content: space-between;
	font-size: 22rpx;
	color: #888888;
}

.warn {
	color: #D46A49;
}

.empty {
	text-align: center;
	color: #999999;
	font-size: 24rpx;
	padding-top: 100rpx;
}
</style>
