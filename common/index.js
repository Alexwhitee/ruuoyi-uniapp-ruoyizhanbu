import store from '../store'
import setting from './config'

/**
 * 处理认证过期/失败 - 统一的 401 错误处理
 * 清除缓存并跳转到登录页面
 * @param {String} msg 错误信息
 */
function handleAuthExpired(msg = "登录已过期，请重新登录") {
	console.log('📨 错误信息:', msg)

	// 检查是否已在处理中
	if (window.__isHandlingAuthExpired) {
		return
	}
	window.__isHandlingAuthExpired = true

	try {
		// 清除本地存储的用户信息和token
		uni.removeStorageSync('userInfo')
		uni.removeStorageSync('token')
		uni.removeStorageSync('clientId')
		console.log('  ✓ 本地存储已清除')

		// 清除 Vuex 中的用户信息
		if (store && store.commit) {
			console.log('  • Vuex store 存在')
			store.commit('setToken', '')
			store.commit('setUserInfo', {})
			console.log('  ✓ Vuex 状态已清除')
		} else {
			console.warn('  ⚠️ Vuex store 不存在或无法访问')
		}

		// 防止重复显示弹窗（使用 flag 标记）
		if (window.__isShowingAuthExpiredModal) {
			console.warn('⚠️ [防重弹窗] 弹窗已显示，忽略重复触发')
			window.__isHandlingAuthExpired = false
			return
		}
		window.__isShowingAuthExpiredModal = true
		console.log('  ✓ 无重复弹窗')

		// 显示提示并跳转
		// #ifndef MP-WEIXIN
		// H5/小程序非微信平台：使用 Modal
		console.log('📱 [平台检测] 使用 H5/小程序 Modal 方案')
		uni.showModal({
			title: "认证失败",
			content: msg || "登录已过期，请重新登录",
			showCancel: false,
			success() {
				console.log('✓ [Modal] 用户点击确认')
				window.__isShowingAuthExpiredModal = false
				console.log('🔄 [跳转] 准备跳转到 /pages/h5/login')
				uni.reLaunch({
					url: "/pages/h5/login"
				})
				console.log('✅ [跳转] reLaunch 已调用')
			},
			fail(err) {
				console.error('❌ [Modal] 显示失败:', err)
				window.__isShowingAuthExpiredModal = false
				window.__isHandlingAuthExpired = false
			}
		})
		// #endif

		// #ifdef MP-WEIXIN
		// 微信小程序：使用 Toast
		uni.showToast({
			title: msg || "登录已过期，请重新登录",
			icon: 'none',
			duration: 2000,
			success() {
				console.log('✓ [Toast] 显示成功')
				setTimeout(() => {
					window.__isShowingAuthExpiredModal = false
					uni.reLaunch({
						url: "/pages/h5/login"
					})
					console.log('✅ [跳转] reLaunch 已调用')
				}, 2000)
			},
			fail(err) {
				console.error('❌ [Toast] 显示失败:', err)
				window.__isShowingAuthExpiredModal = false
				window.__isHandlingAuthExpired = false
			}
		})
		// #endif

		console.warn('%c🔐 [handleAuthExpired] 处理完成', 'color: red; font-size: 14px;')
	} catch (error) {
		console.error('❌ [handleAuthExpired] 执行出错:', error)
		window.__isShowingAuthExpiredModal = false
		window.__isHandlingAuthExpired = false
		throw error
	}
}

async function request(service, method = 'GET', data = {}, header = {
	'content-type': 'application/x-www-form-urlencoded;charset=utf-8'
}, relogin = true) {
	console.log(`📤 [请求开始] ${method} ${service}`, {
		data: data,
		token: uni.getStorageSync('token') ? '✓ 存在' : '✗ 不存在'
	})

	let token = uni.getStorageSync('token');
	let key= "Authorization" //key的名称
	header[key] = "Bearer "+token

	// 后端 SecurityConfig 要求每个已登录请求携带 clientid（header 或参数），
	// 且需与 token 内写入的 clientid 一致，否则抛 NotLoginException(客户端ID与Token不匹配)。
	let clientId = uni.getStorageSync('clientId');
	if (clientId) {
		header['clientid'] = clientId;
	}

	console.log(`🔐 [认证头] ${key}: Bearer ${token ? token.substring(0, 20) + '...' : '(无)'}`)
	if (clientId) {
		console.log(`🆔 [客户端头] clientid: ${clientId}`)
	}

	var [err, res] = await uni.request({
		url: setting.base_url + service,
		method: method,
		data: {
			...data
		},
		header: header,
		timeout: 65000
	})

	return new Promise(function(resolve, reject) {
		if (err) {
			console.error('❌ [网络错误] 请求失败', {
				errMsg: err.errMsg,
				service: service,
				error: err
			})
			if (err.errMsg) {
				reject(err.errMsg)
			} else {
				reject('网络请求失败')
			}
		} else {
			console.log(`📥 [响应接收] ${service}`, {
				statusCode: res.statusCode,
				dataCode: res.data?.code,
				dataStatus: res.data?.status,
				msg: res.data?.msg,
				fullResponse: res.data
			})

			// 检查是否返回 401 未授权状态码（认证失败）
			if (res.data.code == 401) {
				console.error('🔐 [401 认证失败检测到！]', {
					url: service,
					code: res.data.code,
					msg: res.data.msg || "未授权"
				})
				console.log('🧹 [开始清理] 准备清除缓存并跳转登录...')
				// 触发认证失败处理：清除缓存 + 跳转登录
				handleAuthExpired(res.data.msg || "认证失败，请重新登录")
				reject({
					code: 401,
					msg: res.data.msg || "登录已过期，请重新登录"
				})
				return  // 重要：返回，避免继续执行
			}

			// 检查其他业务级错误
			if (res.data.status == 101 || res.data.status == 102) {
				console.warn('⚠ [需要登录] 状态码: ' + res.data.status, {
					msg: res.data.msg,
					service: service
				})
				// #ifndef MP-WEIXIN
				uni.showModal({
					title: "提示",
					content: res.data.msg || "请先登录",
					success() {
						uni.reLaunch({
							url: "/pages/h5/login"
						})
					}
				})
				// #endif

				// #ifdef MP-WEIXIN
				uni.showToast({
					title: res.data.msg || "请先登录",
					icon: 'none',
					duration: 2000,
					success() {
						setTimeout(() => {
							uni.reLaunch({
								url: "/pages/login/login"
							})
						}, 1000)
					}
				})
				// #endif

				reject("请登录以继续")
				return  // 重要：返回，避免继续执行
			}

			if (res.data.status == 501) {
				console.error('❌ [系统错误] 状态码:', res.data.status, {
					msg: res.data.msg,
					service: service
				})
				uni.showModal({
					title: "提示",
					content: res.data.msg || "系统错误",
					success() {
						uni.reLaunch({
							url: "/pages/h5/login"
						})
					}
				})
				reject(res.data)
				return  // 重要：返回，避免继续执行
			}

			// 其他情况正常返回数据
			console.log(`✅ [请求成功] ${service}`, {
				code: res.data.code,
				msg: res.data.msg,
				data: res.data.data ? '✓ 有数据' : '✗ 无数据'
			})
			resolve(res.data)
		}
	})
}

function formatTime(timeStamp) {
	var date = new Date()
	date.setTime(timeStamp * 1000)
	var y = date.getFullYear()
	var m = date.getMonth() + 1
	m = m < 10 ? ('0' + m) : m
	var d = date.getDate()
	d = d < 10 ? ('0' + d) : d
	var h = date.getHours()
	h = h < 10 ? ('0' + h) : h
	var minute = date.getMinutes()
	var second = date.getSeconds()
	minute = minute < 10 ? ('0' + minute) : minute
	second = second < 10 ? ('0' + second) : second
	return y + '-' + m + '-' + d + ' ' + h + ':' + minute + ':' + second
};

function checkAuth(mobile = true, auth = true) {
	if (!store.state.token) {
		uni.showModal({
			title: '提示',
			content: "尚未登录，请先登录！",
			confirmText: "去登录",
			success: (res) => {
				if (res.confirm) {
					uni.navigateTo({
						url: "/pages/h5/login"
					})
				} else {
					uni.navigateBack({
						delta: 1
					})
				}
			}
		})
		return false
	}
	if (!store.state.userInfo.mobile && mobile) {
		uni.showModal({
			title: '提示',
			content: "请先绑定手机",
			confirmText: "去绑定",
			success: (res) => {
				if (res.confirm) {
					uni.navigateTo({
						url: "/pages/h5/register"
					})
				} else {
					uni.navigateBack({
						delta: 1
					})
				}
			}
		})
		return false
	}
	if (!store.state.userInfo.is_auth && store.state.config.need_auth == '1' && auth) {
		uni.showModal({
			title: '提示',
			content: "请先进行实名认证才能发布信息",
			confirmText: "去认证",
			success: (res) => {
				if (res.confirm) {
					uni.navigateTo({
						url: "/pages/auth/user_auth"
					})
				} else {
					uni.navigateBack({
						delta: 1
					})
				}
			}
		})
		return false
	} else {
		return true
	}
}

function isWeChat() {
	//window.navigator.userAgent属性包含了浏览器类型、版本、操作系统类型、浏览器引擎类型等信息，这个属性可以用来判断浏览器类型
	var ua = window.navigator.userAgent.toLowerCase();
	//通过正则表达式匹配ua中是否含有MicroMessenger字符串
	if (ua.match(/MicroMessenger/i) == 'micromessenger') {
		return true;
	} else {
		return false;
	}
}

function jsApiCall(data, callback_succ_func, callback_error_func) {
	uni.showLoading()
	//使用原生的，避免初始化appid问题  
	WeixinJSBridge.invoke('getBrandWCPayRequest', {
			appId: data['appId'],
			timeStamp: data['timestamp'],
			nonceStr: data['nonceStr'], // 支付签名随机串，不长于 32 位  
			package: data['package'], // 统一支付接口返回的prepay_id参数值，提交格式如：prepay_id=\*\*\*）  
			signType: data['signType'], // 签名方式，默认为'SHA1'，使用新版支付需传入'MD5'  
			paySign: data['paySign'], // 支付签名  
		},
		function(res) {
			var msg = res.err_msg ? res.err_msg : res.errMsg;
			// uni.hideLoading()
			//WeixinJSBridge.log(msg);  
			switch (msg) {
				case 'get_brand_wcpay_request:ok': //支付成功时  
					if (callback_succ_func) {
						callback_succ_func(res);
					} else {
						uni.showLoading({
							title: '支付成功，跳转中...'
						})
						setTimeout(function() {
							// uni.hideLoading()
							uni.switchTab({
								url: '/pages/tab/order'
							})
						}, 200);
					}
					break;
				default: //支付失败时  
					WeixinJSBridge.log('支付失败!' + msg + ',请返回重试.');
					if (callback_error_func) {
						callback_error_func({
							msg: msg
						});
					}
					break;
			}
		})
}

function wxJsapiPay(data, callback_succ_func, callback_error_func) {
	if (!isWeChat()) {
		return;
	}
	if (typeof WeixinJSBridge == "undefined") {
		if (document.addEventListener) {
			document.addEventListener('WeixinJSBridgeReady', jsApiCall, false);
		} else if (document.attachEvent) {
			document.attachEvent('WeixinJSBridgeReady', jsApiCall);
			document.attachEvent('onWeixinJSBridgeReady', jsApiCall);
		}
	} else {
		jsApiCall(data, callback_succ_func, callback_error_func);
	}
}

export {
	request,
	formatTime,
	checkAuth,
	isWeChat,
	wxJsapiPay,
	handleAuthExpired
}
