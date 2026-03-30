/**
 * 统一请求封装
 * 基于 uni.request，统一处理网关地址、错误提示、响应格式
 */
import { API_BASE_URL, REQUEST_TIMEOUT, SUCCESS_CODE } from './config.js'

/**
 * 发起 HTTP 请求
 * @param {Object} options - 请求配置
 * @param {String} options.url - 接口路径（会自动拼接网关地址）
 * @param {String} options.method - 请求方法（GET/POST/PUT/DELETE）
 * @param {Object} options.data - 请求体（POST/PUT 时使用）
 * @param {Object} options.header - 自定义请求头
 * @param {Boolean} options.showLoading - 是否显示加载提示（默认 true）
 * @returns {Promise} 返回 Promise，resolve 时返回 data 字段内容
 */
export function request(options = {}) {
	const {
		url,
		method = 'GET',
		data = {},
		header = {},
		showLoading = true
	} = options

	// 显示加载提示
	if (showLoading) {
		uni.showLoading({
			title: '加载中...',
			mask: true
		})
	}

	// 从本地存储读取会员信息（用于需要 memberId 的接口）
	const memberInfo = uni.getStorageSync('memberInfo') || {}
	
	// 构建完整 URL
	const fullUrl = url.startsWith('http') ? url : `${API_BASE_URL}${url}`

	// 构建请求头
	const requestHeader = {
		'Content-Type': 'application/json',
		...header
	}

	// 如果需要 JWT Token（员工端接口），可以从本地读取
	// 顾客端接口一般不需要，这里先预留
	// if (memberInfo.token) {
	//   requestHeader['Authorization'] = `Bearer ${memberInfo.token}`
	// }

	return new Promise((resolve, reject) => {
		uni.request({
			url: fullUrl,
			method: method,
			data: data,
			header: requestHeader,
			timeout: REQUEST_TIMEOUT,
			success: (res) => {
				// 隐藏加载提示
				if (showLoading) {
					uni.hideLoading()
				}

				// 处理 HTTP 状态码错误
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

				// 处理业务状态码（后端统一响应格式）
				const response = res.data
				if (response.code === SUCCESS_CODE) {
					// 成功：返回 data 字段
					resolve(response.data)
				} else {
					// 业务错误：优先显示 userMessage，否则显示 message
					const errorMsg = response.userMessage || response.message || '操作失败'
					
					// 如果设置了 silentError，不显示错误提示（用于预期的业务错误，如"会员不存在"）
					if (!options.silentError) {
						uni.showToast({
							title: errorMsg,
							icon: 'none',
							duration: 2000
						})
					}
					reject(new Error(errorMsg))
				}
			},
			fail: (err) => {
				// 隐藏加载提示
				if (showLoading) {
					uni.hideLoading()
				}

				// 网络错误处理
				let errorMsg = '网络连接失败，请检查网络'
				if (err.errMsg) {
					if (err.errMsg.includes('timeout')) {
						errorMsg = '请求超时，请重试'
					} else if (err.errMsg.includes('fail')) {
						errorMsg = '请求失败，请检查网络或服务器地址'
					}
				}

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

/**
 * GET 请求快捷方法
 */
export function get(url, params = {}, options = {}) {
	// 将 params 拼接到 URL 上
	let queryString = ''
	if (Object.keys(params).length > 0) {
		queryString = '?' + Object.keys(params)
			.map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
			.join('&')
	}
	return request({
		url: url + queryString,
		method: 'GET',
		...options
	})
}

/**
 * POST 请求快捷方法
 */
export function post(url, data = {}, options = {}) {
	return request({
		url: url,
		method: 'POST',
		data: data,
		...options
	})
}

/**
 * PUT 请求快捷方法
 */
export function put(url, data = {}, options = {}) {
	return request({
		url: url,
		method: 'PUT',
		data: data,
		...options
	})
}

/**
 * DELETE 请求快捷方法
 */
export function del(url, params = {}, options = {}) {
	let queryString = ''
	if (Object.keys(params).length > 0) {
		queryString = '?' + Object.keys(params)
			.map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
			.join('&')
	}
	return request({
		url: url + queryString,
		method: 'DELETE',
		...options
	})
}
