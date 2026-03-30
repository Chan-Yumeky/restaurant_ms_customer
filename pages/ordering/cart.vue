<template>
	<view class="page">
		<view class="header">
			<view class="title">点餐单</view>
			<view class="subtitle">请确认本次点餐内容</view>
		</view>

		<scroll-view class="cart-list" scroll-y="true">
			<view v-if="items.length === 0" class="empty-cart">
				<text>购物车为空</text>
			</view>
			<view class="cart-item" v-for="item in items" :key="item.id">
				<image class="item-image" :src="item.imageUrl || defaultImage" mode="aspectFill" />
				<view class="item-info">
					<view class="item-name">{{ item.name }}</view>
					<view class="item-meta">
						<text class="item-price">¥{{ item.price }}</text>
						<view class="item-qty">
							<text class="qty-btn" @tap="changeQty(item, -1)">－</text>
							<text class="qty-number">{{ item.quantity }}</text>
							<text class="qty-btn" @tap="changeQty(item, 1)">＋</text>
						</view>
					</view>
				</view>
			</view>
		</scroll-view>

		<view class="footer">
			<view class="summary">
				<view>共计 {{ totalCount }} 道菜</view>
				<view>应付 <text class="amount">¥{{ totalAmount }}</text></view>
			</view>
			<view class="footer-buttons">
				<button class="secondary-btn" @tap="goBackMenu">继续加单</button>
				<button class="primary-btn" @tap="goCheckout">现在下单</button>
			</view>
		</view>
	</view>
</template>

<script>
	import { get } from '@/utils/request.js'

	export default {
		data() {
			return {
				defaultImage: '/static/logo.png',
				cartMap: {}, // 购物车：{ menuItemId: quantity }
				menuItems: [], // 所有菜品数据（用于获取菜品详细信息）
				loading: false
			}
		},
		onLoad() {
			// 从本地存储读取购物车数据
			this.loadCartData()
		},
		computed: {
			/**
			 * 购物车商品列表（根据 cartMap 和 menuItems 生成）
			 */
			items() {
				if (!this.cartMap || Object.keys(this.cartMap).length === 0) {
					return []
				}
				
				// 将 cartMap 转换为数组，并补充菜品详细信息
				const items = []
				Object.keys(this.cartMap).forEach(menuItemId => {
					const quantity = this.cartMap[menuItemId]
					if (quantity > 0) {
						// 从 menuItems 中查找对应的菜品信息
						const menuItem = this.menuItems.find(item => item.id == menuItemId)
						if (menuItem) {
							items.push({
								id: menuItem.id,
								menuItemId: menuItem.id,
								name: menuItem.name,
								price: menuItem.price,
								imageUrl: menuItem.imageUrl,
								quantity: quantity
							})
						}
					}
				})
				
				return items
			},
			totalCount() {
				return this.items.reduce((sum, i) => sum + i.quantity, 0)
			},
			totalAmount() {
				return this.items.reduce((sum, i) => sum + i.price * i.quantity, 0).toFixed(2)
			}
		},
		methods: {
			/**
			 * 加载购物车数据
			 */
			async loadCartData() {
				this.loading = true
				
				try {
					// 1. 从本地存储读取购物车
					const savedCartMap = uni.getStorageSync('cartMap')
					if (savedCartMap && typeof savedCartMap === 'object') {
						this.cartMap = savedCartMap
					}
					
					// 2. 如果购物车为空，返回菜单页
					if (Object.keys(this.cartMap).length === 0) {
						uni.showToast({
							title: '购物车为空',
							icon: 'none'
						})
						setTimeout(() => {
							uni.navigateBack()
						}, 1500)
						return
					}
					
					// 3. 加载菜单数据（用于获取菜品详细信息）
					await this.loadMenuItems()
				} catch (error) {
					console.error('加载购物车数据失败:', error)
					uni.showToast({
						title: '加载失败，请重试',
						icon: 'none'
					})
				} finally {
					this.loading = false
				}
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
					// 如果加载失败，不影响购物车显示（使用已保存的数据）
				}
			},
			
			/**
			 * 修改菜品数量
			 */
			changeQty(item, delta) {
				const currentQty = this.cartMap[item.menuItemId] || 0
				const newQty = currentQty + delta
				
				if (newQty <= 0) {
					// 数量为0时，从购物车中移除
					delete this.cartMap[item.menuItemId]
				} else {
					// 更新数量
					this.cartMap[item.menuItemId] = newQty
				}
				
				// 保存到本地存储（立即保存，防止被恢复逻辑覆盖）
				this.saveCartToStorage()
				
				// 如果购物车为空，提示但不自动返回（让用户自己决定）
				if (Object.keys(this.cartMap).length === 0) {
					uni.showToast({
						title: '购物车已清空',
						icon: 'none',
						duration: 1500
					})
					// 不再自动返回，让用户自己点击"继续加单"按钮
				}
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
			 * 返回菜单页
			 */
			goBackMenu() {
				// 保存购物车数据
				this.saveCartToStorage()
				// 直接跳转到菜单页，而不是 navigateBack（因为可能从结账页来）
				uni.navigateTo({
					url: '/pages/ordering/menu'
				})
			},
			
			/**
			 * 跳转到结账页
			 */
			goCheckout() {
				// 检查购物车是否为空
				if (this.items.length === 0) {
					uni.showToast({
						title: '请先选择菜品',
						icon: 'none'
					})
					return
				}
				
				// 保存购物车数据
				this.saveCartToStorage()
				
				// 跳转到结账页
				uni.navigateTo({
					url: '/pages/ordering/checkout'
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

	.title {
		font-size: 32rpx;
		color: #333333;
		margin-bottom: 4rpx;
	}

	.subtitle {
		font-size: 24rpx;
		color: #999999;
	}

	.cart-list {
		flex: 1;
		margin: 16rpx 24rpx;
		background-color: #FFFFFF;
		border-radius: 24rpx;
		padding: 16rpx 20rpx;
		box-sizing: border-box;
	}
	
	.empty-cart {
		padding: 80rpx 0;
		text-align: center;
		color: #999999;
		font-size: 28rpx;
	}

	.cart-item {
		display: flex;
		padding: 16rpx 0;
		border-bottom-width: 1rpx;
		border-bottom-style: solid;
		border-bottom-color: #F0F0F0;
	}

	.cart-item:last-child {
		border-bottom-width: 0;
	}

	.item-image {
		width: 120rpx;
		height: 120rpx;
		border-radius: 12rpx;
		margin-right: 16rpx;
		background-color: #F5F5F5;
	}

	.item-info {
		flex: 1;
		display: flex;
		flex-direction: column;
	}

	.item-name {
		font-size: 28rpx;
		color: #333333;
		margin-bottom: 12rpx;
	}

	.item-meta {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-top: auto;
	}

	.item-price {
		font-size: 26rpx;
		color: #C8A057;
	}

	.item-qty {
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
		padding: 0 10rpx;
	}

	.qty-number {
		font-size: 26rpx;
		color: #333333;
		padding: 0 8rpx;
	}

	.footer {
		padding: 16rpx 24rpx 32rpx;
		background-color: #F7F5F2;
	}

	.summary {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 16rpx;
		font-size: 26rpx;
		color: #333333;
	}

	.amount {
		color: #C8A057;
		font-weight: 600;
	}

	.footer-buttons {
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

