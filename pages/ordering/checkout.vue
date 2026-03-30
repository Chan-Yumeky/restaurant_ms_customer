<template>
	<view class="page">
		<view class="header">
			<view class="title">结账单</view>
			<view class="subtitle">请确认账单金额，如有问题可联系服务员</view>
		</view>

		<scroll-view class="order-detail" scroll-y="true">
			<view class="card">
				<view class="card-title">订单明细</view>
				<view class="order-item" v-for="item in displayOrderItems" :key="item.key">
					<view class="item-name">{{ item.name }}</view>
					<view class="item-qty-price">
						<text class="item-qty">x{{ item.quantity }}</text>
						<text class="item-subtotal">¥{{ (item.price * item.quantity).toFixed(2) }}</text>
					</view>
				</view>
			</view>

			<view class="card">
				<view class="row">
					<text>桌位号</text>
					<text class="strong">{{ tableDisplayName }}</text>
				</view>
				<view class="row">
					<text>菜品合计</text>
					<text>{{ totalCount }} 道菜</text>
				</view>
				<view v-if="canShowCouponPicker" class="row clickable" @tap="pickCoupon">
					<text>优惠券</text>
					<text class="coupon-value">{{ selectedCouponLabel }}</text>
				</view>
				<view v-if="canShowCouponPicker && couponDiscountAmount > 0" class="row">
					<text>优惠金额</text>
					<text class="discount-amount">-¥{{ couponDiscountAmount.toFixed(2) }}</text>
				</view>
				<view class="row total">
					<text>{{ canShowCouponPicker ? '实付金额' : '应付金额' }}</text>
					<text class="amount">¥{{ payableAmount }}</text>
				</view>
				<view v-if="canShowCouponPicker && couponDiscountAmount > 0" class="tips">原订单金额 ¥{{ originalOrderAmount }}</view>
			</view>
		</scroll-view>

		<view class="footer-buttons">
			<button class="secondary-btn" @tap="goHome">返回首页</button>
			<!-- 如果购物车有菜品，显示"确认下单"或"确认加菜" -->
			<button v-if="orderItems.length > 0" class="primary-btn" @tap="handleSubmitOrder" :disabled="submitting">
				{{ submitting ? '提交中...' : (currentOrderId ? '确认加菜' : '确认下单') }}
			</button>
			<!-- 如果购物车为空但有当前订单，显示"现在付款" -->
			<button v-else-if="currentOrderId" class="primary-btn" @tap="handlePay" :disabled="paying">
				{{ paying ? '支付中...' : '现在付款（模拟）' }}
			</button>
		</view>
	</view>
</template>

<script>
	import { get, post } from '@/utils/request.js'
	const PICKED_COUPON_STORAGE_KEY = 'checkoutPickedCoupon'

	export default {
		data() {
			return {
				tableId: null,
				tableToken: null,
				tableCode: '',
				cartMap: {}, // 购物车：{ menuItemId: quantity }
				menuItems: [], // 所有菜品数据
				currentOrderDetailItems: [], // 当前订单累计菜品（来自后端）
				currentOrderTotalAmount: 0, // 当前订单累计金额（来自后端）
				memberInfo: null, // 会员信息
				availableCoupons: [], // 未使用优惠券列表
				selectedCouponId: null, // 结账页已选优惠券ID（仅付款前使用）
				paymentPreview: null, // 后端支付试算结果（用于金额展示）
				currentOrderId: null, // 当前订单ID（如果有）
				paying: false, // 支付中标志
				submitting: false // 提交订单中标志
			}
		},
		onLoad(query) {
			// 从路由参数获取桌位信息
			if (query && query.tableId) {
				this.tableId = query.tableId
				this.tableCode = query.tableCode || ''
				this.tableToken = query.tableToken || null
			}
			
			// 加载购物车和会员数据
			this.loadCheckoutData()
		},
		onShow() {
			// 从“优惠券选择页”返回后恢复已选结果
			this.restorePickedCouponSelection()
		},
		onBackPress() {
			// H5/App 可拦截系统返回；小程序不生效时不影响默认行为
			this.goBackMenu()
			return true
		},
		computed: {
			tableDisplayName() {
				if (this.tableCode) return this.tableCode
				if (this.tableId) return `桌位${this.tableId}`
				return '当前桌位'
			},
			/**
			 * 订单明细列表
			 */
			orderItems() {
				if (!this.cartMap || Object.keys(this.cartMap).length === 0) {
					return []
				}
				
				const items = []
				Object.keys(this.cartMap).forEach(menuItemId => {
					const quantity = this.cartMap[menuItemId]
					if (quantity > 0) {
						const menuItem = this.menuItems.find(item => item.id == menuItemId)
						if (menuItem) {
							items.push({
								menuItemId: menuItem.id,
								name: menuItem.name,
								price: menuItem.price,
								quantity: quantity
							})
						}
					}
				})
				
				return items
			},
			totalCount() {
				return this.displayOrderItems.reduce((sum, i) => sum + i.quantity, 0)
			},
			totalAmount() {
				if (this.orderItems.length > 0) {
					return this.orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0).toFixed(2)
				}
				return Number(this.currentOrderTotalAmount || 0).toFixed(2)
			},
			totalAmountNumber() {
				return Number(this.totalAmount || 0)
			},
			originalOrderAmount() {
				if (this.paymentPreview && typeof this.paymentPreview.baseAmount === 'number') {
					return this.paymentPreview.baseAmount.toFixed(2)
				}
				return this.totalAmountNumber.toFixed(2)
			},
			couponDiscountAmount() {
				if (this.canShowCouponPicker && this.paymentPreview && typeof this.paymentPreview.discountAmount === 'number') {
					return this.paymentPreview.discountAmount
				}
				// 优惠仅在付款阶段生效，且必须有已选优惠券
				if (!this.canShowCouponPicker || !this.selectedCoupon) return 0
				const orderAmount = this.totalAmountNumber
				const coupon = this.selectedCoupon
				const amountOff = Number(coupon.amount || 0)
				const discount = Number(coupon.discount || 0)
				if (amountOff > 0) {
					return Math.min(amountOff, orderAmount)
				}
				if (discount > 0 && discount < 1) {
					return Number((orderAmount * (1 - discount)).toFixed(2))
				}
				return 0
			},
			payableAmount() {
				if (this.canShowCouponPicker && this.paymentPreview && typeof this.paymentPreview.payableAmount === 'number') {
					return this.paymentPreview.payableAmount.toFixed(2)
				}
				const payable = this.totalAmountNumber - this.couponDiscountAmount
				return Math.max(0, payable).toFixed(2)
			},
			selectedCoupon() {
				return this.availableCoupons.find(c => c.id === this.selectedCouponId) || null
			},
			canShowCouponPicker() {
				// 仅在“现在付款”阶段显示：已有订单且购物车为空
				return !!this.currentOrderId && this.orderItems.length === 0
			},
			selectedCouponLabel() {
				if (!this.memberInfo || !this.memberInfo.memberId) return '登录后可用'
				if (!this.canShowCouponPicker) return '付款前可选'
				if (!this.selectedCoupon) {
					return this.availableCoupons.length > 0 ? `${this.availableCoupons.length} 张可用，点击选择` : '暂无可用券'
				}
				const coupon = this.selectedCoupon
				if (coupon.amount > 0) return `${coupon.name} -¥${coupon.amount.toFixed(2)}`
				if (coupon.discount > 0) return `${coupon.name} ${(coupon.discount * 10).toFixed(1)}折`
				return coupon.name || '已选择'
			},
			/**
			 * 页面展示用订单明细：
			 * - 有待提交购物车时，显示“本次待提交菜品”
			 * - 购物车为空时，显示“后端当前订单累计菜品”
			 */
			displayOrderItems() {
				if (this.orderItems.length > 0) {
					return this.orderItems.map((item, idx) => ({
						...item,
						key: `cart_${item.menuItemId || idx}`
					}))
				}
				return this.currentOrderDetailItems.map((item, idx) => ({
					...item,
					key: `order_${item.menuItemId || item.name || idx}_${idx}`
				}))
			}
		},
		methods: {
			/**
			 * 加载结账数据
			 */
			async loadCheckoutData() {
				try {
					// 1. 从本地存储读取购物车
					const savedCartMap = uni.getStorageSync('cartMap')
					if (savedCartMap && typeof savedCartMap === 'object') {
						this.cartMap = savedCartMap
					}
					
					// 2. 从本地存储读取会员信息
					const savedMemberInfo = uni.getStorageSync('memberInfo')
					if (savedMemberInfo) {
						this.memberInfo = savedMemberInfo
						await this.loadAvailableCoupons()
					}
					
					// 3. 从本地存储读取桌位信息（如果路由参数没有）
					if (!this.tableId) {
						const savedTableId = uni.getStorageSync('tableId')
						const savedTableToken = uni.getStorageSync('tableToken')
						const savedTableCode = uni.getStorageSync('tableCode')
						if (savedTableId) {
							this.tableId = savedTableId
							this.tableToken = savedTableToken
							this.tableCode = savedTableCode || ''
						}
					}
					
					// 4. 检查是否有当前订单（优先使用本地存储的 orderId，不直接访问接口，避免桌位状态限制干扰）
					this.restoreCurrentOrderIdFromStorage()

					// 4.5 如果本地有当前订单ID，先校验后端 order.status 是否仍可操作（避免按钮显示与后端拒绝不一致）
					if (this.currentOrderId) {
						const status = await this.fetchOrderStatus(this.currentOrderId)
						if (status && String(status).toUpperCase() !== 'PENDING') {
							try {
								const key = `currentOrderId_${this.tableId}`
								uni.removeStorageSync(key)
							} catch (e) {}
							this.currentOrderId = null
							this.currentOrderDetailItems = []
							this.currentOrderTotalAmount = 0
						}
					}
					
					// 5. 如果购物车为空且没有当前订单，返回
					if (Object.keys(this.cartMap).length === 0 && !this.currentOrderId) {
						uni.showToast({
							title: '购物车为空',
							icon: 'none'
						})
						setTimeout(() => {
							uni.navigateBack()
						}, 1500)
						return
					}
					
					// 6. 加载菜单数据（用于获取菜品详细信息）
					await this.loadMenuItems()

					// 7. 如果已有当前订单，加载订单累计明细（用于购物车清空后仍展示完整订单）
					if (this.currentOrderId) {
						await this.loadCurrentOrderDetail(this.currentOrderId)
						await this.refreshPaymentPreview(true)
					}
				} catch (error) {
					console.error('加载结账数据失败:', error)
				}
			},
			async loadAvailableCoupons() {
				if (!this.memberInfo || !this.memberInfo.memberId) {
					this.availableCoupons = []
					this.selectedCouponId = null
					return
				}
				try {
					const list = await get(`/api/member/coupon/member/${this.memberInfo.memberId}`, { status: 'UNUSED' }, {
						showLoading: false,
						silentError: true
					})
					const normalized = (Array.isArray(list) ? list : []).map(item => ({
						id: item?.id || item?.couponId,
						name: item?.name || '优惠券',
						amount: Number(item?.amount || 0),
						discount: Number(item?.discount || 0),
						minAmount: Number(item?.minAmount || 0),
						expireDate: item?.expireDate || ''
					})).filter(c => !!c.id)
					this.availableCoupons = normalized
					this.ensureCouponSelectionValid()
				} catch (e) {
					this.availableCoupons = []
					this.selectedCouponId = null
				}
			},
			ensureCouponSelectionValid() {
				if (!this.selectedCouponId) return true
				const coupon = this.availableCoupons.find(c => c.id === this.selectedCouponId)
				if (!coupon) {
					this.selectedCouponId = null
					return false
				}
				const orderAmount = this.totalAmountNumber
				const minAmount = Number(coupon.minAmount || 0)
				if (minAmount > 0 && orderAmount < minAmount) {
					this.selectedCouponId = null
					uni.showToast({
						title: `订单金额未达券门槛（满¥${minAmount.toFixed(2)}）`,
						icon: 'none'
					})
					return false
				}
				return true
			},
			pickCoupon() {
				// 仅在“准备付款”阶段允许选券（已有订单ID且购物车为空）
				if (!this.canShowCouponPicker) {
					uni.showToast({
						title: '请在付款前选择优惠券',
						icon: 'none'
					})
					return
				}
				if (!this.memberInfo || !this.memberInfo.memberId) {
					uni.showToast({
						title: '请先登录会员',
						icon: 'none'
					})
					return
				}
				uni.navigateTo({
					url: `/pages/member/coupon-picker?amount=${encodeURIComponent(this.totalAmount)}&selectedCouponId=${encodeURIComponent(String(this.selectedCouponId || ''))}`
				})
			},
			restorePickedCouponSelection() {
				try {
					const picked = uni.getStorageSync(PICKED_COUPON_STORAGE_KEY)
					if (!picked || typeof picked !== 'object') return
					this.selectedCouponId = picked.couponId ? Number(picked.couponId) : null
					uni.removeStorageSync(PICKED_COUPON_STORAGE_KEY)
					this.ensureCouponSelectionValid()
					this.refreshPaymentPreview(true)
				} catch (e) {}
			},
			
			/**
			 * 加载菜单数据
			 */
			async loadMenuItems() {
				try {
					const menuList = await get('/api/operation/ordering/menu/list', {}, {
						showLoading: false
					})
					
					if (Array.isArray(menuList)) {
						this.menuItems = menuList
					}
				} catch (error) {
					console.error('加载菜单失败:', error)
				}
			},
			
			/**
			 * 返回菜单页
			 */
			goBackMenu() {
				// 保存购物车数据（如果有）
				if (Object.keys(this.cartMap).length > 0) {
					try {
						uni.setStorageSync('cartMap', this.cartMap)
					} catch (e) {
						console.error('保存购物车失败:', e)
					}
				}
				// 跳转到菜单页
				uni.navigateTo({
					url: '/pages/ordering/menu'
				})
			},

			/**
			 * 返回首页
			 */
			goHome() {
				// 保存购物车（如有）
				if (Object.keys(this.cartMap).length > 0) {
					try {
						uni.setStorageSync('cartMap', this.cartMap)
					} catch (e) {}
				}
				// 优先切到首页 Tab；若非 Tab 页面，使用 reLaunch 兜底
				try {
					uni.switchTab({ url: '/pages/index/index' })
				} catch (e) {
					uni.reLaunch({ url: '/pages/index/index' })
				}
			},
			
			/**
			 * 从本地存储恢复当前订单ID（不访问后端接口）
			 */
			restoreCurrentOrderIdFromStorage() {
				if (!this.tableId) return
				try {
					const key = `currentOrderId_${this.tableId}`
					const stored = uni.getStorageSync(key)
					if (stored) {
						this.currentOrderId = stored
					}
				} catch (e) {
					console.error('恢复当前订单ID失败:', e)
				}
			},
			
			/**
			 * 提交订单（创建订单或加菜，不支付）
			 */
			async handleSubmitOrder() {
				// 检查必要信息
				if (!this.tableId || !this.tableToken) {
					uni.showToast({
						title: '缺少桌位信息，请重新扫码',
						icon: 'none'
					})
					return
				}
				
				if (this.orderItems.length === 0) {
					uni.showToast({
						title: '请先选择菜品',
						icon: 'none'
					})
					return
				}
				
				if (this.submitting) return
				this.submitting = true
				
				try {
					// 先从本地恢复是否已经有当前订单
					this.restoreCurrentOrderIdFromStorage()

					// 如果存在本地的 currentOrderId，先校验该订单当前状态是否允许加菜
					if (this.currentOrderId) {
						try {
							const status = await this.fetchOrderStatus(this.currentOrderId)
							const invalidStatuses = ['CANCELLED', 'CANCELED', 'PAID', 'PAYED', 'FINISHED', 'COMPLETED', 'CLOSED']
							if (status && invalidStatuses.includes(String(status).toUpperCase())) {
								// 订单已不可加菜，清理本地 currentOrderId，转为走新建订单流程
								const key = `currentOrderId_${this.tableId}`
								uni.removeStorageSync(key)
								this.currentOrderId = null
							}
						} catch (e) {
							// 若查询订单状态失败，不阻塞；保守继续尝试（可能仍可加菜）
						}
					}

					const isAddItems = !!this.currentOrderId // 记录是否是加菜操作（可能在上面被置空）
					let orderId = null
					
					if (this.currentOrderId) {
						// 如果有当前订单，调用加菜接口
						console.log('加菜：当前订单ID =', this.currentOrderId, '，菜品数量 =', this.orderItems.length)
						try {
							orderId = await this.addItemsToOrder(this.currentOrderId)
							console.log('加菜成功，订单ID =', orderId)
							// 确保 currentOrderId 被设置（addItemsToOrder 中已经设置，这里确保一下）
							this.currentOrderId = orderId
						} catch (addErr) {
							// 若因“订单状态不允许加菜”等原因失败，则自动转为新建订单流程
							const msg = (addErr && addErr.message) ? String(addErr.message) : ''
							const notAllowedKeywords = ['不允许加菜', 'CANCELLED', 'CANCELED', '已付款', 'PAID', 'PAYED', '已完成', '已关闭', 'CLOSED']
							if (notAllowedKeywords.some(k => msg.toUpperCase().includes(k.toUpperCase()))) {
								// 清理本地 currentOrderId，创建新订单
								try {
									const key = `currentOrderId_${this.tableId}`
									uni.removeStorageSync(key)
								} catch (_) {}
								this.currentOrderId = null

								console.log('检测到原订单已不可加菜，自动创建新订单')
								const orderData = await this.createOrder()
								if (!orderData || !orderData.orderId) {
									throw new Error('创建订单失败')
								}
								orderId = orderData.orderId
								this.currentOrderId = orderId
								try {
									const key = `currentOrderId_${this.tableId}`
									uni.setStorageSync(key, orderId)
								} catch (_) {}
							} else {
								throw addErr
							}
						}
					} else {
						// 如果没有当前订单，创建新订单
						console.log('创建新订单，菜品数量 =', this.orderItems.length)
						const orderData = await this.createOrder()
						if (!orderData || !orderData.orderId) {
							throw new Error('创建订单失败')
						}
						orderId = orderData.orderId
						this.currentOrderId = orderId

						// 将当前订单ID持久化，供后续加菜和支付使用
						try {
							const key = `currentOrderId_${this.tableId}`
							uni.setStorageSync(key, orderId)
							console.log('保存当前订单ID到本地:', key, '=', orderId)
						} catch (e) {
							console.error('保存当前订单ID失败:', e)
						}
					}
					
					// 清空购物车
					uni.removeStorageSync('cartMap')
					this.cartMap = {}
					
					// 设置"已下单"标记，防止菜单页从后端恢复订单到购物车
					try {
						const orderSubmittedKey = `orderSubmitted_${this.tableId}`
						uni.setStorageSync(orderSubmittedKey, true)
					} catch (e) {
						console.error('保存已下单标记失败:', e)
					}
					
					// 提示成功（根据操作类型显示不同提示）
					uni.showToast({
						title: isAddItems ? '加菜成功' : '下单成功',
						icon: 'success'
					})

					// 提交成功后，立即刷新当前订单累计明细
					if (orderId) {
						await this.loadCurrentOrderDetail(orderId)
						// 订单创建成功后可进入“付款前选券”阶段
						await this.loadAvailableCoupons()
						// 新订单默认不选券，避免沿用历史选择
						this.selectedCouponId = null
						await this.refreshPaymentPreview(true)
					}
					
					// 按钮状态会自动更新：
					// - 购物车已清空（orderItems.length === 0）
					// - 有当前订单（currentOrderId 已设置）
					// - 按钮会显示为"现在付款"
					
				} catch (error) {
					console.error('提交订单失败:', error)
					// 错误提示已在 request.js 中统一处理
				} finally {
					this.submitting = false
				}
			},

			/**
			 * 查询订单状态
			 * 接口：GET /api/operation/ordering/order/{orderId}
			 */
			async fetchOrderStatus(orderId) {
				if (!orderId) return null
				try {
					const detail = await get(`/api/operation/ordering/order/${orderId}`, {}, { showLoading: false })
					// 兼容多种返回形态
					// 可能是 { status: 'CREATED', ... } 或 { order: { status: 'CREATED', ... }, items: [...] }
					const status = detail?.status || detail?.order?.status || null
					return status
				} catch (e) {
					// 查询不到状态不视为致命错误，返回 null
					return null
				}
			},

			/**
			 * 加载并标准化当前订单详情，作为“累计订单明细”展示
			 */
			async loadCurrentOrderDetail(orderId) {
				if (!orderId) return
				try {
					const detail = await get(`/api/operation/ordering/order/${orderId}`, {}, { showLoading: false })
					const order = detail?.order || detail || {}
					const rawItems = detail?.items || order?.items || []

					this.currentOrderDetailItems = (Array.isArray(rawItems) ? rawItems : []).map((item) => {
						const menuItem = item?.menuItem || {}
						const menuItemId = item?.menuItemId || menuItem?.id || item?.id || null
						const name = item?.name || item?.menuItemName || menuItem?.name || '未命名菜品'
						const quantity = Number(item?.quantity || 0)
						const price = Number(
							item?.price ??
							item?.unitPrice ??
							menuItem?.price ??
							0
						)
						return { menuItemId, name, quantity, price }
					}).filter(item => item.quantity > 0)

					const backendTotal = Number(order?.totalAmount)
					if (!Number.isNaN(backendTotal)) {
						this.currentOrderTotalAmount = backendTotal
					} else {
						this.currentOrderTotalAmount = this.currentOrderDetailItems
							.reduce((sum, item) => sum + (item.price * item.quantity), 0)
					}
				} catch (e) {
					console.error('加载当前订单详情失败:', e)
				}
			},

			normalizePaymentPreview(previewRaw) {
				const preview = previewRaw || {}
				const pickNumber = (obj, keys) => {
					for (const key of keys) {
						const value = Number(obj?.[key])
						if (!Number.isNaN(value)) return value
					}
					return null
				}
				let baseAmount = pickNumber(preview, [
					'orderAmount',
					'originalAmount',
					'totalAmount',
					'beforeDiscountAmount',
					'originAmount'
				])
				let discountAmount = pickNumber(preview, [
					'discountAmount',
					'couponDiscountAmount',
					'reduceAmount'
				])
				let payableAmount = pickNumber(preview, [
					'payAmount',
					'finalAmount',
					'actualAmount',
					'payableAmount',
					'amountToPay'
				])
				if (baseAmount === null) baseAmount = this.totalAmountNumber
				if (discountAmount === null) discountAmount = 0
				if (payableAmount === null) payableAmount = Math.max(0, baseAmount - discountAmount)
				return {
					baseAmount,
					discountAmount: Math.max(0, discountAmount),
					payableAmount: Math.max(0, payableAmount)
				}
			},

			async refreshPaymentPreview(silent = true) {
				if (!this.canShowCouponPicker || !this.currentOrderId || !this.tableId || !this.tableToken) {
					this.paymentPreview = null
					return null
				}
				try {
					const preview = await this.previewPayment(this.currentOrderId, this.selectedCouponId)
					this.paymentPreview = this.normalizePaymentPreview(preview)
					return this.paymentPreview
				} catch (e) {
					this.paymentPreview = null
					if (!silent) throw e
					return null
				}
			},
			
			/**
			 * 处理支付
			 */
			async handlePay() {
				if (!this.currentOrderId) {
					// 尝试从本地恢复订单ID
					this.restoreCurrentOrderIdFromStorage()
					if (!this.currentOrderId) {
						uni.showToast({
							title: '请先下单',
							icon: 'none'
						})
						return
					}
				}
				
				if (this.paying) return
				this.paying = true
				
				try {
					// 付款前校验所选优惠券门槛（金额可能因加菜发生变化）
					this.ensureCouponSelectionValid()

					// 支付前校验订单是否仍允许支付，避免订单已取消/不可付时误触
					const status = await this.fetchOrderStatus(this.currentOrderId)
					if (status && String(status).toUpperCase() !== 'PENDING') {
						uni.showToast({
							title: '当前订单不可支付，请重新下单',
							icon: 'none'
						})
						// 清理本地缓存，防止回到点餐页还显示“去结账”
						if (this.tableId) {
							uni.removeStorageSync(`currentOrderId_${this.tableId}`)
							uni.removeStorageSync(`orderSubmitted_${this.tableId}`)
						}
						this.currentOrderId = null
						return
					}

					// 支付前调用后端试算，提前发现券不可用或桌码失效等问题
					await this.refreshPaymentPreview(false)

					// 支付订单（顾客端新接口：请求体传 tableId/tableToken/paymentMethod/couponId）
					await this.payOrder(this.currentOrderId, this.selectedCouponId)
					
					// 清空购物车
					uni.removeStorageSync('cartMap')

					// 清理当前订单ID缓存和已下单标记（表示本次用餐已结束）
					try {
						if (this.tableId) {
							const currentOrderIdKey = `currentOrderId_${this.tableId}`
							uni.removeStorageSync(currentOrderIdKey)
							const orderSubmittedKey = `orderSubmitted_${this.tableId}`
							uni.removeStorageSync(orderSubmittedKey)
						}
					} catch (e) {
						console.error('清理订单标记失败:', e)
					}
					
					// 跳转到订单结果页
					uni.redirectTo({
						url: `/pages/order/result?orderId=${this.currentOrderId}`
					})
				} catch (error) {
					console.error('支付失败:', error)
					// 错误提示已在 request.js 中统一处理
				} finally {
					this.paying = false
				}
			},
			
			/**
			 * 创建订单
			 */
			async createOrder() {
				// 构建请求体
				const requestData = {
					tableId: this.tableId,
					tableToken: this.tableToken,
					customerName: this.memberInfo?.name || '顾客',
					customerPhone: this.memberInfo?.phone || '',
					// 优惠券改为“付款前选择”，创建订单阶段不绑定 couponId
					remark: '',
					couponId: null,
					memberId: this.memberInfo?.memberId || null,
					items: this.orderItems.map(item => ({
						menuItemId: item.menuItemId,
						quantity: item.quantity
					}))
				}
				
				// 调用创建订单接口
				const resp = await post('/api/operation/ordering/order/create', requestData, {
					showLoading: true
				})

				// 兼容不同的返回结构，统一抽取 orderId
				const orderId =
					resp?.orderId ||
					resp?.id ||
					resp?.order?.id ||
					resp?.orderId?.id

				return {
					orderId,
					raw: resp
				}
			},
			
			/**
			 * 加菜到现有订单
			 * 接口：POST /api/operation/ordering/order/{orderId}/items/add
			 * 
			 * 根据后端文档，加菜接口返回完整的订单详情，包含：
			 * - order: 订单基本信息（包含更新后的 totalAmount）
			 * - items: 所有菜品列表（原有+新增）
			 */
			async addItemsToOrder(orderId) {
				if (!orderId) {
					throw new Error('订单ID不能为空')
				}
				
				if (!this.tableId || !this.tableToken) {
					throw new Error('缺少桌位信息')
				}
				
				if (this.orderItems.length === 0) {
					throw new Error('没有要添加的菜品')
				}
				
				const requestData = {
					tableId: this.tableId,
					tableToken: this.tableToken,
					items: this.orderItems.map(item => ({
						menuItemId: item.menuItemId,
						quantity: item.quantity
					}))
				}
				
				console.log('调用加菜接口:', {
					url: `/api/operation/ordering/order/${orderId}/items/add`,
					requestData,
					要添加的菜品数量: this.orderItems.length
				})
				
				const result = await post(`/api/operation/ordering/order/${orderId}/items/add`, requestData, {
					showLoading: true
				})
				
				console.log('加菜接口返回:', result)
				
				// 根据后端文档，返回格式为：
				// { code: 200, data: { order: {...}, items: [...] } }
				// 或者直接返回 { order: {...}, items: [...] }
				const orderDetail = result.data || result
				
				// 验证返回的订单ID是否匹配
				const returnedOrderId = orderDetail.order?.id || orderDetail.orderId || orderDetail.id
				if (returnedOrderId && returnedOrderId != orderId) {
					console.warn('加菜返回的订单ID与请求不一致:', {
						请求的订单ID: orderId,
						返回的订单ID: returnedOrderId
					})
				}
				
				// 验证返回的菜品列表
				const returnedItems = orderDetail.items || []
				console.log('加菜后订单总菜品数:', returnedItems.length)
				console.log('加菜后订单总金额:', orderDetail.order?.totalAmount || orderDetail.totalAmount)
				
				// 验证新加的菜品是否在返回列表中
				const addedMenuItemIds = this.orderItems.map(item => item.menuItemId)
				const returnedMenuItemIds = returnedItems.map(item => item.menuItemId || item.menuItem?.id)
				const allAddedItemsFound = addedMenuItemIds.every(id => returnedMenuItemIds.includes(id))
				
				if (!allAddedItemsFound) {
					console.warn('加菜验证：部分菜品可能未成功添加到订单', {
						请求添加的菜品ID: addedMenuItemIds,
						返回的菜品ID: returnedMenuItemIds
					})
				} else {
					console.log('✅ 加菜验证成功：所有菜品已添加到订单')
				}
				
				// 加菜成功后，确保订单ID被保存
				if (orderId) {
					try {
						const key = `currentOrderId_${this.tableId}`
						uni.setStorageSync(key, orderId)
						this.currentOrderId = orderId
					} catch (e) {
						console.error('保存当前订单ID失败:', e)
					}
				}
				
				return orderId
			},
			
			/**
			 * 支付试算（不落库）
			 * 接口：POST /api/operation/ordering/order/{orderId}/payment/preview
			 */
			async previewPayment(orderId, couponId = null) {
				if (!orderId) return null
				const requestData = {
					tableId: Number(this.tableId),
					tableToken: this.tableToken,
					couponId: couponId || null
				}
				const result = await post(`/api/operation/ordering/order/${orderId}/payment/preview`, requestData, {
					showLoading: false
				})
				return result || null
			},

			/**
			 * 支付订单
			 * 接口：POST /api/operation/ordering/order/{orderId}/pay
			 */
			async payOrder(orderId, couponId = null) {
				const normalizedCouponId = Number(couponId)
				const hasCouponId = !Number.isNaN(normalizedCouponId) && normalizedCouponId > 0
				const requestData = {
					tableId: Number(this.tableId),
					tableToken: this.tableToken,
					paymentMethod: 'WECHAT',
					couponId: hasCouponId ? normalizedCouponId : null
				}
				// 兼容后端不同解析方式：couponId 同时放 body + query
				let url = `/api/operation/ordering/order/${orderId}/pay?paymentMethod=WECHAT`
				if (hasCouponId) {
					url += `&couponId=${encodeURIComponent(String(normalizedCouponId))}`
				}
				console.log('支付请求参数:', { url, requestData })
				await post(url, requestData, {
					showLoading: false // 创建订单已显示 loading，这里不重复显示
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

	.order-detail {
		flex: 1;
		margin-bottom: 16rpx;
	}
	
	.card {
		background-color: #FFFFFF;
		border-radius: 24rpx;
		padding: 24rpx 28rpx;
		box-sizing: border-box;
		margin-bottom: 16rpx;
	}
	
	.card-title {
		font-size: 28rpx;
		color: #333333;
		font-weight: 600;
		margin-bottom: 16rpx;
	}
	
	.order-item {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 12rpx 0;
		border-bottom-width: 1rpx;
		border-bottom-style: solid;
		border-bottom-color: #F0F0F0;
	}
	
	.order-item:last-child {
		border-bottom-width: 0;
	}
	
	.item-name {
		font-size: 26rpx;
		color: #333333;
		flex: 1;
	}
	
	.item-qty-price {
		display: flex;
		align-items: center;
		gap: 16rpx;
	}
	
	.item-qty {
		font-size: 24rpx;
		color: #666666;
	}
	
	.item-subtotal {
		font-size: 26rpx;
		color: #C8A057;
		min-width: 100rpx;
		text-align: right;
	}

	.row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		font-size: 26rpx;
		color: #333333;
		margin-bottom: 16rpx;
	}

	.row.clickable {
		padding: 8rpx 0;
	}

	.coupon-value {
		color: #C8A057;
		font-size: 24rpx;
		max-width: 430rpx;
		text-align: right;
	}

	.discount-amount {
		color: #C97A3A;
		font-size: 24rpx;
	}

	.row.total {
		margin-top: 12rpx;
		border-top-width: 1rpx;
		border-top-style: solid;
		border-top-color: #F0F0F0;
		padding-top: 16rpx;
	}

	.strong {
		font-weight: 600;
	}

	.amount {
		color: #C8A057;
		font-size: 32rpx;
		font-weight: 600;
	}

	.tips {
		margin-top: 16rpx;
		font-size: 22rpx;
		color: #999999;
	}

	.footer-buttons {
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

