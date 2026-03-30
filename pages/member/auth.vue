<template>
	<view class="page">
		<view class="header">
			<view class="title">会员登录注册</view>
			<view class="subtitle">使用手机号成为本店会员，享受积分与优惠券</view>
		</view>

		<view class="form-card">
			<input
				class="input"
				type="number"
				maxlength="11"
				v-model="phone"
				placeholder="请输入手机号"
			/>
			<input
				class="input"
				type="text"
				v-model="name"
				placeholder="请输入姓名（选填）"
			/>
			<button class="primary-btn" @tap="submit" :disabled="submitting">
				{{ submitting ? '处理中...' : '成为会员并登录' }}
			</button>
		</view>

		<view class="tips">
			<text>• 首次使用将自动注册为会员</text>
			<text>• 已注册会员将直接登录</text>
		</view>
	</view>
</template>

<script>
	import { get, post } from '@/utils/request.js'
	import { API_BASE_URL } from '@/utils/config.js'

	export default {
		data() {
			return {
				from: 'home',
				nextUrl: '',
				phone: '',
				name: '',
				submitting: false
			}
		},
		onLoad(query) {
			if (query && query.from) {
				this.from = decodeURIComponent(query.from)
			}
			if (query && query.next) {
				// next 传入的是一个页面 URL（如 /pages/ordering/menu?...）
				this.nextUrl = decodeURIComponent(query.next)
			}
		},
		methods: {
			/**
			 * 提交登录/注册
			 * 逻辑：先查询会员是否存在，如果不存在则注册，如果存在则直接登录
			 */
			async submit() {
				// 验证手机号
				if (!this.phone || this.phone.length !== 11) {
					uni.showToast({ 
						title: '请填写正确的手机号', 
						icon: 'none' 
					})
					return
				}

				// 验证手机号格式（简单验证）
				const phoneRegex = /^1[3-9]\d{9}$/
				if (!phoneRegex.test(this.phone)) {
					uni.showToast({ 
						title: '手机号格式不正确', 
						icon: 'none' 
					})
					return
				}

				if (this.submitting) return
				this.submitting = true

				try {
					// 先查询会员是否存在
					let memberInfo = null
					try {
						memberInfo = await get(`/api/member/phone/${this.phone}`, {}, {
							showLoading: false,
							silentError: true // 静默处理错误，不显示 toast（会员不存在是正常情况）
						})
						console.log('查询到已存在会员:', memberInfo)
					} catch (error) {
						// 会员不存在的情况：可能是HTTP 404，也可能是业务错误码返回"会员不存在"
						const errorMsg = error.message || ''
						const isMemberNotFound = 
							errorMsg.includes('404') || 
							errorMsg.includes('会员不存在') || 
							errorMsg.includes('不存在') ||
							errorMsg.includes('not found') ||
							errorMsg.includes('Not Found')
						
						if (isMemberNotFound) {
							console.log('会员不存在，开始注册流程')
							memberInfo = null
						} else {
							// 其他错误（如网络错误），直接抛出
							console.error('查询会员失败:', error)
							throw error
						}
					}

					// 如果会员不存在，则注册
					if (!memberInfo) {
						console.log('注册新会员，手机号:', this.phone, '姓名:', this.name)
						
						// 构建 form-data 格式的数据
						const formData = {
							phone: this.phone
						}
						if (this.name && this.name.trim()) {
							formData.name = this.name.trim()
						}

						// 使用 uni.request 直接发送 form-data
						memberInfo = await this.registerMember(formData)
						console.log('注册成功，会员信息:', memberInfo)
					}

					// 保存会员信息到本地存储
					const savedMemberInfo = {
						memberId: memberInfo.id,
						phone: memberInfo.phone,
						name: memberInfo.name || '',
						points: memberInfo.points || 0,
						totalConsumption: memberInfo.totalConsumption || 0,
						orderCount: memberInfo.orderCount || 0
					}
					uni.setStorageSync('memberInfo', savedMemberInfo)

					uni.showToast({ 
						title: memberInfo.id ? '登录成功' : '注册成功', 
						icon: 'success' 
					})

					// 延迟返回，让用户看到成功提示
					setTimeout(() => {
						// 登录后如果有“下一步”URL，就直接跳到对应页面
						// 否则回退到上一个页面（保持兼容）
						if (this.nextUrl) {
							uni.redirectTo({ url: this.nextUrl })
						} else {
							uni.navigateBack()
						}
					}, 600)

				} catch (error) {
					console.error('登录/注册失败:', error)
					// 错误提示已在 request.js 中统一处理
				} finally {
					this.submitting = false
				}
			},

			/**
			 * 注册会员
			 * 接口：POST /api/member/register
			 * 使用 form-data 格式（application/x-www-form-urlencoded）
			 */
			registerMember(formData) {
				return new Promise((resolve, reject) => {
					// 将对象转换为 URL 编码的字符串
					const formDataString = Object.keys(formData)
						.map(key => `${encodeURIComponent(key)}=${encodeURIComponent(formData[key])}`)
						.join('&')

					uni.request({
						url: `${API_BASE_URL}/api/member/register`,
						method: 'POST',
						data: formDataString,
						header: {
							'Content-Type': 'application/x-www-form-urlencoded'
						},
						success: (res) => {
							if (res.statusCode !== 200) {
								const errorMsg = res.data?.userMessage || res.data?.message || `请求失败（${res.statusCode}）`
								uni.showToast({
									title: errorMsg,
									icon: 'none',
									duration: 2000
								})
								reject(new Error(errorMsg))
								return
							}

							const response = res.data
							if (response.code === 200) {
								resolve(response.data)
							} else {
								const errorMsg = response.userMessage || response.message || '注册失败'
								uni.showToast({
									title: errorMsg,
									icon: 'none',
									duration: 2000
								})
								reject(new Error(errorMsg))
							}
						},
						fail: (err) => {
							const errorMsg = err.errMsg || '网络连接失败，请检查网络'
							uni.showToast({
								title: errorMsg,
								icon: 'none',
								duration: 2000
							})
							reject(new Error(errorMsg))
						}
					})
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
		margin-bottom: 24rpx;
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

	.form-card {
		background-color: #FFFFFF;
		border-radius: 24rpx;
		padding: 24rpx 28rpx;
		box-sizing: border-box;
	}

	.input {
		height: 80rpx;
		line-height: 80rpx;
		border-bottom-width: 1rpx;
		border-bottom-style: solid;
		border-bottom-color: #F0F0F0;
		font-size: 28rpx;
		margin-bottom: 12rpx;
	}

	.primary-btn {
		margin-top: 24rpx;
		width: 100%;
		height: 80rpx;
		line-height: 80rpx;
		border-radius: 999rpx;
		background-color: #C8A057;
		color: #FFFFFF;
		font-size: 28rpx;
	}

	.tips {
		margin-top: 16rpx;
		font-size: 22rpx;
		color: #999999;
	}
</style>

