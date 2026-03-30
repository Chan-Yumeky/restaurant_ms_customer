<template>
	<view class="page">
		<view class="header">
			<view class="restaurant-name">食在顺臻品盛宴</view>
			<view class="table-info">桌位：{{ tableDisplayName }}</view>
		</view>

		<view class="content">
			<scroll-view class="category-list" scroll-y="true">
				<view
					v-for="(cat,index) in categories"
					:key="cat.id"
					class="category-item"
					:class="{ active: index === activeCategoryIndex }"
					@tap="activeCategoryIndex = index"
				>
					{{ cat.name }}
				</view>
			</scroll-view>

			<scroll-view class="menu-list" scroll-y="true">
				<view
					v-for="item in activeMenuItems"
					:key="item.id"
					class="menu-item"
				>
					<image class="menu-image" :src="item.imageUrl || defaultImage" mode="aspectFill" />
					<view class="menu-info">
						<view class="menu-name">{{ item.name }}</view>
						<view class="menu-price">¥{{ item.price }}</view>
						<view class="menu-actions">
							<view class="quantity-box" v-if="cartMap[item.id]">
								<text class="qty-btn" @tap="changeQty(item, -1)">－</text>
								<text class="qty-number">{{ cartMap[item.id] }}</text>
								<text class="qty-btn" @tap="changeQty(item, 1)">＋</text>
							</view>
							<button
								v-else
								class="add-btn"
								size="mini"
								@tap="changeQty(item, 1)"
							>＋</button>
						</view>
					</view>
				</view>
			</scroll-view>
		</view>

		<view class="cart-fab" v-if="totalCount > 0" @tap="goCart">
			<text class="cart-icon">🛒</text>
			<text class="cart-badge">{{ totalCount }}</text>
		</view>

		<!-- 当已创建过订单但购物车为空时，允许直接去结账（严格要求订单层 order.status === PENDING） -->
		<view class="pay-fab" v-if="totalCount === 0 && currentOrderId && payEligible" @tap="goCheckout">
		<text class="pay-text">去结账</text>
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
				defaultImage: '/static/logo.png',
				categories: [], // 从接口获取的分类列表（完整对象，包含 id, name, sortOrder 等）
				activeCategoryIndex: 0,
				menuItems: [], // 从接口获取的所有菜品
				cartMap: {}, // 购物车：{ menuItemId: quantity }
			currentOrderId: null, // 当前进行中的订单ID（用于“待结账”直接入口）
				payEligible: false, // 是否允许“去结账”（订单层必须 PENDING）
				loading: false,
			}
		},
		onLoad(query) {
			if (query && query.tableId) {
				// 正常从过渡页带参数进入
				this.tableId = query.tableId
				this.tableCode = query.tableCode || ''
				this.tableToken = query.tableToken || null
			} else {
				// 优先用本地存储（从扫码入口写入）
				try {
					const savedTableId = uni.getStorageSync('tableId')
					const savedTableToken = uni.getStorageSync('tableToken')
					const savedTableCode = uni.getStorageSync('tableCode')
					if (savedTableId) {
						this.tableId = savedTableId
						this.tableToken = savedTableToken
						this.tableCode = savedTableCode || ''
					}
				} catch (e) {
					console.error('读取桌位信息失败:', e)
				}
			}

			// 缺少关键桌位凭证则不允许继续（避免串桌/误入固定桌位）
			if (!this.tableId || !this.tableToken) {
				uni.showToast({
					title: '缺少桌位信息，请重新扫码入座',
					icon: 'none'
				})
				setTimeout(() => {
					uni.navigateBack({ delta: 1 })
				}, 1200)
				return
			}

			// 同步保存一次（防止后续页面拿不到）
			try {
				uni.setStorageSync('tableId', this.tableId)
				uni.setStorageSync('tableCode', this.tableCode)
				uni.setStorageSync('tableToken', this.tableToken)
			} catch (e) {
				console.error('保存桌位信息失败:', e)
			}
			// 加载菜单数据
			this.loadMenu()
			
			// 尝试恢复当前订单（如果有）
			this.restoreCurrentOrder()
		},
		computed: {
			tableDisplayName() {
				if (this.tableCode) return this.tableCode
				if (this.tableId) return `桌位${this.tableId}`
				return '当前桌位'
			},
			/**
			 * 当前选中分类的菜品列表
			 */
			activeMenuItems() {
				if (this.categories.length === 0 || this.menuItems.length === 0) {
					return []
				}
				const activeCategory = this.categories[this.activeCategoryIndex]
				if (!activeCategory) return []
				// 过滤出当前分类的菜品，使用 categoryId 匹配（更准确）
				// 接口固定只返回 ACTIVE 状态菜品，但这里也做一次过滤确保安全
				return this.menuItems.filter(item => 
					item.categoryId === activeCategory.id && item.status === 'ACTIVE'
				)
			},
			totalCount() {
				return Object.values(this.cartMap).reduce((sum, n) => sum + n, 0)
			}
		},
		methods: {
			/**
			 * 加载菜单列表
			 * 按照文档建议：先调用分类列表接口，再调用菜品列表接口
			 */
			async loadMenu() {
				if (this.loading) return
				this.loading = true

				try {
					// 1. 先调用分类列表接口，获取所有启用的分类（包含 sortOrder 用于排序）
					const categoryList = await get('/api/operation/menu/category/list', {}, {
						showLoading: false // 分类接口不显示 loading，避免闪烁
					})

					// 2. 调用菜品列表接口，获取所有激活状态的菜品
					// 注意：正确路径是 /api/operation/ordering/menu/list（不是 /api/ordering/menu/list）
					const menuList = await get('/api/operation/ordering/menu/list', {}, {
						showLoading: true
					})

					// 处理分类数据
					if (Array.isArray(categoryList) && categoryList.length > 0) {
						// 按 sortOrder 排序，如果 sortOrder 相同则按 name 排序
						this.categories = categoryList
							.filter(cat => cat.status === 'ACTIVE') // 确保只显示启用的分类
							.sort((a, b) => {
								// 先按 sortOrder 排序
								if (a.sortOrder !== b.sortOrder) {
									return (a.sortOrder || 0) - (b.sortOrder || 0)
								}
								// sortOrder 相同时按 name 排序
								return (a.name || '').localeCompare(b.name || '')
							})
					} else {
						this.categories = []
					}

					// 处理菜品数据
					if (Array.isArray(menuList) && menuList.length > 0) {
						// 保存所有菜品（接口固定只返回 ACTIVE 状态）
						this.menuItems = menuList
					} else {
						this.menuItems = []
					}

					// 如果分类列表不为空，默认选中第一个
					if (this.categories.length > 0) {
						this.activeCategoryIndex = 0
					} else if (this.menuItems.length === 0) {
						// 既没有分类也没有菜品
						uni.showToast({
							title: '暂无菜品',
							icon: 'none'
						})
					}
				} catch (error) {
					console.error('加载菜单失败:', error)
					// 错误提示已在 request.js 中统一处理
					this.menuItems = []
					this.categories = []
				} finally {
					this.loading = false
				}
			},

			
			/**
			 * 修改购物车中菜品的数量
			 */
			changeQty(item, delta) {
				const current = this.cartMap[item.id] || 0
				const next = current + delta
				if (next <= 0) {
					// 数量减到 0，从购物车移除
					const copy = { ...this.cartMap }
					delete copy[item.id]
					this.cartMap = copy
				} else {
					// 更新数量
					this.cartMap = {
						...this.cartMap,
						[item.id]: next
					}
				}
				// 保存购物车到本地存储（可选，用于页面刷新后恢复）
				this.saveCartToStorage()
			},

			/**
			 * 保存购物车到本地存储
			 */
			saveCartToStorage() {
				try {
					uni.setStorageSync('cartMap', this.cartMap)
				} catch (e) {
					console.error('保存购物车失败:', e)
				}
			},

			/**
			 * 从本地存储恢复购物车
			 */
			restoreCartFromStorage() {
				try {
					const saved = uni.getStorageSync('cartMap')
					if (saved && typeof saved === 'object') {
						this.cartMap = saved
					}
				} catch (e) {
					console.error('恢复购物车失败:', e)
				}
			},
			
			/**
			 * 恢复当前桌位的未完成订单
			 * 根据文档：GET /api/operation/ordering/order/current?tableId={tableId}&tableToken={tableToken}
			 * 
			 * 重要：只有在本地购物车为空且没有已下单标记时，才从后端恢复订单
			 * 这样可以避免覆盖用户正在编辑的购物车
			 */
			async restoreCurrentOrder() {
				// 每次进入点餐页都重置：避免从上一次会话残留影响 UI
				this.currentOrderId = null
				this.payEligible = false

				// 如果没有桌位信息，无法恢复订单
				if (!this.tableId || !this.tableToken) {
					// 如果没有桌位信息，尝试从本地存储恢复购物车
					this.restoreCartFromStorage()
					return
				}
				
				// 先检查本地购物车是否为空
				const localCart = uni.getStorageSync('cartMap')
				if (localCart && typeof localCart === 'object' && Object.keys(localCart).length > 0) {
					// 如果本地购物车不为空，说明用户正在编辑，不恢复后端订单
					this.restoreCartFromStorage()
					return
				}
				
				// 检查是否已经有已下单标记（下单成功后设置的标记）
				const orderSubmittedKey = `orderSubmitted_${this.tableId}`
				const orderSubmitted = uni.getStorageSync(orderSubmittedKey)
				if (orderSubmitted) {
					// 如果已经下单，说明购物车应该为空，不恢复后端订单到购物车
					// 但可以恢复订单ID，用于后续加菜
					this.restoreCurrentOrderIdFromStorage()
					return
				}
				
				try {
					// 调用接口查询当前订单
					const currentOrder = await get('/api/operation/ordering/order/current', {
						tableId: this.tableId,
						tableToken: this.tableToken
					}, {
						showLoading: false // 静默加载，不显示 loading
					})
					
					// 如果返回了订单数据，恢复到购物车
					if (currentOrder && currentOrder.items && Array.isArray(currentOrder.items)) {
						// 将订单明细恢复到购物车
						const restoredCartMap = {}
						currentOrder.items.forEach(item => {
							if (item.menuItemId && item.quantity > 0) {
								restoredCartMap[item.menuItemId] = item.quantity
							}
						})
						
						// 更新购物车
						this.cartMap = restoredCartMap
						// 保存到本地存储
						this.saveCartToStorage()
						
						// 保存订单ID，用于后续加菜
						if (currentOrder.orderId) {
							const key = `currentOrderId_${this.tableId}`
							uni.setStorageSync(key, currentOrder.orderId)
						}
						
						// 提示用户
						uni.showToast({
							title: '已恢复本桌当前订单',
							icon: 'success',
							duration: 2000
						})
					}
				} catch (error) {
					// 没有进行中的订单是非常常见的正常情况（比如第一次点餐）
					// 后端目前是通过业务错误码 + userMessage 返回"当前桌位没有进行中的订单: {tableId}"
					// 这里统一视为"无当前订单"，不再在控制台打印一长串错误
					this.restoreCartFromStorage()
				}
			},
			
			/**
			 * 从本地存储恢复当前订单ID
			 */
			restoreCurrentOrderIdFromStorage() {
				if (!this.tableId) return
				try {
					const key = `currentOrderId_${this.tableId}`
					const stored = uni.getStorageSync(key)
					if (stored) {
						// 供 UI 使用：用于在购物车为空时直接“去结账”
						this.currentOrderId = stored
						// 需要严格校验：只有 PENDING 才显示“去结账”
						this.checkOrderPayEligibility(stored)
					}
				} catch (e) {
					console.error('恢复当前订单ID失败:', e)
				}
			},
			/**
			 * 校验当前订单是否仍可结账（严格依赖后端：order.status === PENDING）
			 */
			async checkOrderPayEligibility(orderId) {
				if (!orderId) return
				try {
					const detail = await get(`/api/operation/ordering/order/${orderId}`, {}, { showLoading: false, silentError: true })
					const status = String(detail?.order?.status || detail?.status || '').toUpperCase()
					if (status === 'PENDING') {
						this.payEligible = true
						return
					}

					// 不允许支付：隐藏入口并清理本地缓存
					this.payEligible = false
					if (this.tableId) {
						uni.removeStorageSync(`currentOrderId_${this.tableId}`)
						uni.removeStorageSync(`orderSubmitted_${this.tableId}`)
					}
					this.currentOrderId = null
				} catch (e) {
					// 校验失败时保守隐藏
					this.payEligible = false
				}
			},

			/**
			 * 跳转到购物车页面
			 */
			goCart() {
				// 将购物车数据通过路由参数或全局状态传递
				// 这里先用简单方式：通过本地存储传递
				this.saveCartToStorage()
				uni.navigateTo({
					url: '/pages/ordering/cart'
				})
			},

			/**
			 * 直接进入结账页：仅用于“购物车为空但仍存在待结账订单”的场景
			 */
			goCheckout() {
				// 兜底：如果当前没有订单，不要跳转
				if (!this.currentOrderId) return

				uni.navigateTo({
					url: `/pages/ordering/checkout?tableId=${encodeURIComponent(String(this.tableId))}&tableCode=${encodeURIComponent(
						this.tableCode || ''
					)}&tableToken=${encodeURIComponent(String(this.tableToken || ''))}`
				})
			}
		}
	}
</script>

<style>
	.page {
		min-height: 100vh;
		background-color: #F7F5F2;
		display: flex;
		flex-direction: column;
	}

	.header {
		padding: 24rpx 24rpx 12rpx;
	}

	.restaurant-name {
		font-size: 32rpx;
		color: #333333;
		margin-bottom: 6rpx;
	}

	.table-info {
		font-size: 24rpx;
		color: #999999;
	}

	.content {
		flex: 1;
		display: flex;
	}

	.category-list {
		width: 180rpx;
		background-color: #F8F6F1;
	}

            .category-item {
		padding: 26rpx 12rpx;
		font-size: 26rpx;
		color: #666666;
		text-align: center;
	}

	.category-item.active {
		background-color: #FFFFFF;
		color: #C8A057;
		font-weight: 600;
	}

	.menu-list {
		flex: 1;
		background-color: #FFFFFF;
		padding: 16rpx 16rpx 80rpx;
		box-sizing: border-box;
	}

	.menu-item {
		display: flex;
		padding: 16rpx 0;
		border-bottom-width: 1rpx;
		border-bottom-style: solid;
		border-bottom-color: #F0F0F0;
	}

	.menu-image {
		width: 140rpx;
		height: 140rpx;
		border-radius: 12rpx;
		margin-right: 16rpx;
		background-color: #F5F5F5;
	}

	.menu-info {
		flex: 1;
		display: flex;
		flex-direction: column;
	}

	.menu-name {
		font-size: 28rpx;
		color: #333333;
		margin-bottom: 12rpx;
	}

	.menu-price {
		font-size: 26rpx;
		color: #C8A057;
		margin-bottom: 12rpx;
	}

	.menu-actions {
		margin-top: auto;
		display: flex;
		justify-content: flex-end;
		align-items: center;
		width: 100%;
	}

	.add-btn {
		background-color: #C8A057;
		color: #FFFFFF;
		border-radius: 999rpx;
		padding: 0 24rpx;
		font-size: 26rpx;
		margin-left: auto; /* 确保按钮靠右 */
	}

	.quantity-box {
		display: flex;
		align-items: center;
		border-radius: 999rpx;
		border-width: 1rpx;
		border-style: solid;
		border-color: #C8A057;
		padding: 4rpx 8rpx;
	}

	.qty-btn {
		font-size: 26rpx;
		color: #C8A057;
		padding: 0 12rpx;
	}

	.qty-number {
		font-size: 26rpx;
		color: #333333;
		padding: 0 8rpx;
	}

	.cart-fab {
		position: fixed;
		right: 32rpx;
		bottom: 48rpx;
		width: 100rpx;
		height: 100rpx;
		border-radius: 50rpx;
		background-color: #C8A057;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.cart-icon {
		color: #FFFFFF;
		font-size: 40rpx;
	}

	.cart-badge {
		position: absolute;
		top: 8rpx;
		right: 12rpx;
		min-width: 32rpx;
		height: 32rpx;
		border-radius: 16rpx;
		background-color: #FF4D4F;
		color: #FFFFFF;
		font-size: 20rpx;
		text-align: center;
		line-height: 32rpx;
	}

	.pay-fab {
		position: fixed;
		left: 24rpx;
		right: 24rpx;
		bottom: 48rpx;
		height: 84rpx;
		border-radius: 999rpx;
		background-color: #C8A057;
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 10;
	}

	.pay-text {
		color: #FFFFFF;
		font-size: 28rpx;
		font-weight: 600;
	}
</style>

