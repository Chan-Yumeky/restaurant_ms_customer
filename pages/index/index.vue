<template>
	<view class="page">
		<!-- 顶部 Banner / 店铺信息 -->
		<view class="banner">
			<view class="banner-title">食在顺臻品盛宴</view>
			<view class="banner-subtitle">中式酒楼 · 点心茶楼</view>
		</view>

		<!-- 会员概览卡片 -->
		<view class="card member-card" @tap="goMember">
			<view class="member-left">
				<view class="member-name">{{ memberDisplayName }}</view>
				<view class="member-tag">微信会员</view>
			</view>
			<view class="member-right">
				<view class="member-stat">
					<text class="stat-number">{{ memberStats.balance }}</text>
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
		</view>

		<!-- 功能入口：扫码点餐 / 预约 -->
		<view class="card entry-card">
			<view class="entry-row">
				<view class="entry-item" @tap="handleScanOrdering">
					<view class="entry-title">扫码点餐</view>
					<view class="entry-subtitle">扫桌码 · 一键点餐</view>
				</view>
				<view class="entry-item" @tap="goCasualReserve">
					<view class="entry-title">桌位预订</view>
					<view class="entry-subtitle">提前预订 · 免排队</view>
				</view>
			</view>
			<view class="entry-row">
				<view class="entry-item" @tap="goBanquetReserve">
					<view class="entry-title">婚宴预订</view>
					<view class="entry-subtitle">婚宴酒席 · 提前锁厅</view>
				</view>
				<view class="entry-item" @tap="goOrders">
					<view class="entry-title">我的订单</view>
					<view class="entry-subtitle">历史账单 · 随时查看</view>
				</view>
			</view>
		</view>

		<!-- 底部提示 -->
		<view class="footer-tip">欢迎使用小程序扫码点餐</view>

		<!-- 自定义底部选择弹层：继续当前桌位 / 重新扫码 -->
		<view
			v-if="showOrderingChoice"
			class="choice-overlay"
			:class="{ 'choice-overlay-visible': choiceAnimating }"
			@tap="closeOrderingChoice"
		>
			<view class="choice-panel" :class="{ 'choice-panel-visible': choiceAnimating }" @tap.stop>
				<view class="choice-title">继续点餐</view>
				<view class="choice-subtitle">检测到你有最近使用的桌位：{{ resumeTableLabel }}</view>
				<button class="choice-btn choice-btn-primary" @tap="continueCurrentDesk">继续当前桌位点餐</button>
				<button class="choice-btn choice-btn-secondary" @tap="rescanDeskCode">重新扫码</button>
				<button class="choice-btn choice-btn-ghost" @tap="closeOrderingChoice">取消</button>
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
				memberStats: {
					balance: 0,
					points: 0,
					coupons: 0
				},
				showOrderingChoice: false,
				choiceAnimating: false,
				resumeOrderingUrl: '',
				resumeTableLabel: '',
				choiceCloseTimer: null
			}
		},
		onShow() {
			this.loadMemberInfo()
			this.loadMemberOverview()
		},
		computed: {
			memberDisplayName() {
				if (!this.memberInfo || !this.memberInfo.phone) {
					return '神秘顾客，欢迎光临'
				}
				const phone = this.memberInfo.phone
				if (phone.length === 11) {
					return phone.substr(0, 3) + '****' + phone.substr(7)
				}
				return this.memberInfo.name || this.memberInfo.phone
			}
		},
		methods: {
			/**
			 * 从二维码内容/URL中解析桌位参数
			 * 支持：
			 * - URL：http://localhost:5174/#/pages/ordering/entry?tableId=15&tableToken=xxx
			 * - query 串：tableId=15&tableToken=xxx
			 */
			parseTableParamsFromQrText(text) {
				if (!text || typeof text !== 'string') return null
				const raw = text.trim()
				let queryStr = raw

				// 若是 URL，优先解析 hash 部分的 query，其次解析 ?query
				try {
					const u = new URL(raw)
					if (u.hash && u.hash.includes('?')) {
						queryStr = u.hash.split('?')[1] || ''
					} else {
						queryStr = u.search ? u.search.substring(1) : ''
					}
				} catch (e) {
					// 非标准 URL，继续按 query 串解析
					if (raw.includes('?')) {
						queryStr = raw.split('?')[1] || ''
					}
				}

				const params = {}
				;(queryStr || '').split('&').forEach(pair => {
					if (!pair) return
					const [k, v] = pair.split('=')
					if (!k) return
					params[decodeURIComponent(k)] = decodeURIComponent(v || '')
				})

				const tableId = params.tableId
				const tableToken = params.tableToken
				const tableCode = params.tableCode || ''
				if (!tableId || !tableToken) return null
				return { tableId, tableToken, tableCode }
			},
			loadMemberInfo() {
				try {
					const info = uni.getStorageSync('memberInfo')
					if (info) {
						this.memberInfo = info
					} else {
						// 本地没有会员信息时，确保内存状态也清空
						this.memberInfo = null
						this.memberStats = {
							balance: 0,
							points: 0,
							coupons: 0
						}
					}
				} catch (e) {
					console.error('loadMemberInfo error', e)
				}
			},
			/**
			 * 拉取会员概览，填充 首页 累计消费/积分/优惠券
			 * 接口：GET /api/member/overview/{memberId}
			 */
			async loadMemberOverview() {
				if (!this.memberInfo || !this.memberInfo.memberId) {
					return
				}
				try {
					const overview = await get(`/api/member/overview/${this.memberInfo.memberId}`, {}, { showLoading: false, silentError: true })
					if (overview) {
						const couponStats = overview.couponStats || {}
						this.memberStats = {
							// 与“我的”页保持一致的取值口径
							// 兼容后端两种字段命名：unusedCount / unused
							coupons: Number(couponStats.unusedCount ?? couponStats.unused ?? 0),
							balance: overview.member?.totalConsumption || 0,
							points: overview.member?.points || 0
						}
						// 将可能更新的积分/累计消费同步回本地，保持一致性
						if (overview.member) {
							const updated = {
								...(this.memberInfo || {}),
								memberId: overview.member.id,
								phone: overview.member.phone,
								name: overview.member.name || (this.memberInfo?.name || ''),
								points: overview.member.points || 0,
								totalConsumption: overview.member.totalConsumption || 0,
								orderCount: overview.member.orderCount || this.memberInfo?.orderCount || 0
							}
							uni.setStorageSync('memberInfo', updated)
							this.memberInfo = updated
						}
					}
				} catch (e) {
					// 失败时不打扰用户，保持兜底 0 值
					console.warn('loadMemberOverview (home) failed:', e?.message || e)
				}
			},
			ensureMemberAndRun(target) {
				if (this.memberInfo && this.memberInfo.memberId) {
					if (typeof target.run === 'function') {
						target.run()
					}
					return
				}
				const from = target.name || 'home'
				const nextUrl = target.nextUrl || target.next || ''
				const url = nextUrl
					? `/pages/member/auth?from=${encodeURIComponent(from)}&next=${encodeURIComponent(nextUrl)}`
					: `/pages/member/auth?from=${encodeURIComponent(from)}`
				uni.navigateTo({ url })
			},
			handleScanOrdering() {
				// 如果之前扫码/点餐过，这里通常能从本地恢复到桌位参数
				let savedTableId = null
				let savedTableToken = null
				let savedTableCode = ''
				try {
					savedTableId = uni.getStorageSync('tableId')
					savedTableToken = uni.getStorageSync('tableToken')
					savedTableCode = uni.getStorageSync('tableCode')
				} catch (e) {}

				const savedMenuUrl =
					savedTableId && savedTableToken
						? `/pages/ordering/menu?tableId=${encodeURIComponent(String(savedTableId))}&tableToken=${encodeURIComponent(
								String(savedTableToken)
							)}&tableCode=${encodeURIComponent(String(savedTableCode || ''))}`
						: ''
				const savedTableLabel = savedTableCode ? String(savedTableCode) : (savedTableId ? `桌位${savedTableId}` : '当前桌位')

				this.ensureMemberAndRun({
					name: 'orderingEntry',
					// 未登录时：默认登录成功后直接进入“继续当前桌位点餐”
					nextUrl: savedMenuUrl,
					run: async () => {
						// 已有桌位缓存：给用户一个“继续当前桌位/重新扫码”的选择
						if (savedMenuUrl) {
							this.resumeOrderingUrl = savedMenuUrl
							this.resumeTableLabel = savedTableLabel
							this.openOrderingChoice()
							return
						}

						// 没有桌位缓存：直接走扫码
						this.handleScanOrderingByScanCode()
					}
				})
			},
			/**
			 * 走扫码流程并导航到点餐入口页（entry）
			 * 二维码必须包含 tableId + tableToken
			 */
			handleScanOrderingByScanCode() {
				// 优先使用扫码（小程序/App支持）；H5/PC 自测也可直接在浏览器打开二维码URL
				return new Promise((resolve) => {
					uni.scanCode({
						success: (res) => {
							const parsed = this.parseTableParamsFromQrText(res?.result || '')
							if (!parsed) {
								uni.showToast({
									title: '二维码缺少桌位参数',
									icon: 'none'
								})
								resolve(false)
								return
							}
							uni.navigateTo({
								url: `/pages/ordering/entry?tableId=${encodeURIComponent(parsed.tableId)}&tableToken=${encodeURIComponent(parsed.tableToken)}&tableCode=${encodeURIComponent(parsed.tableCode || '')}`
							})
							resolve(true)
						},
						fail: () => {
							uni.showToast({
								title: '当前环境不支持扫码，请直接打开二维码链接',
								icon: 'none'
							})
							resolve(false)
						}
					})
				})
			},
			closeOrderingChoice() {
				this.choiceAnimating = false
				if (this.choiceCloseTimer) {
					clearTimeout(this.choiceCloseTimer)
					this.choiceCloseTimer = null
				}
				this.choiceCloseTimer = setTimeout(() => {
					this.showOrderingChoice = false
				}, 220)
			},
			openOrderingChoice() {
				if (this.choiceCloseTimer) {
					clearTimeout(this.choiceCloseTimer)
					this.choiceCloseTimer = null
				}
				this.showOrderingChoice = true
				setTimeout(() => {
					this.choiceAnimating = true
				}, 16)
			},
			continueCurrentDesk() {
				if (!this.resumeOrderingUrl) {
					this.closeOrderingChoice()
					return
				}
				const targetUrl = this.resumeOrderingUrl
				this.closeOrderingChoice()
				uni.navigateTo({ url: targetUrl })
			},
			rescanDeskCode() {
				this.closeOrderingChoice()
				this.handleScanOrderingByScanCode()
			},
			goCasualReserve() {
				this.ensureMemberAndRun({
					name: 'casualReserve',
					run: () => {
						uni.navigateTo({
							url: '/pages/reserve/casual-form'
						})
					}
				})
			},
			goBanquetReserve() {
				this.ensureMemberAndRun({
					name: 'banquetReserve',
					run: () => {
						uni.navigateTo({
							url: '/pages/reserve/banquet-form'
						})
					}
				})
			},
			goOrders() {
				uni.navigateTo({
					url: '/pages/order/list'
				})
			},
			goMember() {
				uni.switchTab({
					url: '/pages/member/profile'
				})
			}
		}
	}
</script>

<style>
	.page {
		min-height: 100vh;
		background-color: #F7F5F2;
		padding: 32rpx 24rpx 48rpx;
		box-sizing: border-box;
	}

	.banner {
		height: 220rpx;
		border-radius: 24rpx;
		background: linear-gradient(135deg, #F6E7C5, #E8D4B0);
		padding: 32rpx;
		box-sizing: border-box;
		margin-bottom: 32rpx;
		display: flex;
		flex-direction: column;
		justify-content: center;
	}

	.banner-title {
		font-size: 40rpx;
		font-weight: 600;
		color: #3B2B16;
		margin-bottom: 8rpx;
	}

	.banner-subtitle {
		font-size: 24rpx;
		color: #6E5A3C;
	}

	.card {
		background-color: #FFFFFF;
		border-radius: 24rpx;
		box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.04);
		margin-bottom: 24rpx;
	}

	.member-card {
		padding: 24rpx 28rpx;
		display: flex;
		justify-content: space-between;
		align-items: center;
	}

	.member-left {
		flex: 1;
	}

	.member-name {
		font-size: 30rpx;
		color: #333333;
		margin-bottom: 12rpx;
	}

	.member-tag {
		display: inline-block;
		font-size: 22rpx;
		color: #FFFFFF;
		background-color: #C8A057;
		padding: 6rpx 16rpx;
		border-radius: 999rpx;
	}

	.member-right {
		display: flex;
		gap: 32rpx;
		margin-left: 24rpx;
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

	.entry-card {
		padding: 24rpx 20rpx 16rpx;
	}

	.entry-row {
		display: flex;
		justify-content: space-between;
		margin-bottom: 12rpx;
	}

	.entry-item {
		flex: 1;
		background-color: #F8F6F1;
		border-radius: 18rpx;
		padding: 20rpx;
		margin: 0 6rpx;
	}

	.entry-title {
		font-size: 28rpx;
		color: #333333;
		margin-bottom: 4rpx;
	}

	.entry-subtitle {
		font-size: 22rpx;
		color: #999999;
	}

	.footer-tip {
		margin-top: 16rpx;
		text-align: center;
		font-size: 22rpx;
		color: #BBBBBB;
	}

	.choice-overlay {
		position: fixed;
		left: 0;
		right: 0;
		top: 0;
		bottom: 0;
		background-color: rgba(0, 0, 0, 0);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0 34rpx;
		box-sizing: border-box;
		z-index: 99;
		transition: background-color 0.22s ease;
	}

	.choice-overlay-visible {
		background-color: rgba(0, 0, 0, 0.45);
	}

	.choice-panel {
		width: 100%;
		max-width: 620rpx;
		background: #FFFFFF;
		border-radius: 30rpx;
		padding: 30rpx 24rpx 18rpx;
		box-sizing: border-box;
		box-shadow: 0 18rpx 48rpx rgba(0, 0, 0, 0.16);
		opacity: 0;
		transform: translateY(20rpx) scale(0.96);
		transition: transform 0.22s ease, opacity 0.22s ease;
	}

	.choice-panel-visible {
		opacity: 1;
		transform: translateY(0) scale(1);
	}

	.choice-title {
		font-size: 32rpx;
		font-weight: 600;
		color: #2F2A22;
		text-align: center;
		margin-bottom: 8rpx;
	}

	.choice-subtitle {
		font-size: 24rpx;
		color: #8A7D69;
		text-align: center;
		margin-bottom: 18rpx;
	}

	.choice-btn {
		width: 100%;
		height: 84rpx;
		line-height: 84rpx;
		border-radius: 18rpx;
		font-size: 30rpx;
		margin-bottom: 14rpx;
	}

	.choice-btn-primary {
		background: linear-gradient(135deg, #D1AE6A, #BE8F46);
		color: #FFFFFF;
	}

	.choice-btn-secondary {
		background-color: #F8F4EB;
		color: #6F5630;
		border: 1rpx solid #E7D9BF;
	}

	.choice-btn-ghost {
		background-color: #F5F5F5;
		color: #666666;
		margin-bottom: 0;
	}
</style>
