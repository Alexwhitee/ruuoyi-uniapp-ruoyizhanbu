<template>
	<view class="content">
		<view class="body">
			<view v-for="(item, index) in arr" :key="index" :id="'message' + item.message_id">
				<view class="body_l" v-if="item.role == 'assistant'">
					<view class="body_lpic a">
						<image src="/static/aichat.png" mode=""></image>
					</view>
					<view class="body_box">
						<!-- 助手消息时间 - 左对齐，在气泡上方 -->
						<view class="message-time message-time-left">{{ formatTime(item.createTime) }}</view>
						<view class="body_jt">
							<u-icon name="play-left-fill" color="#F6F7FB" size="20"></u-icon>
						</view>
						<view class="body_rcon pdg" :class="{'error-message': item.isError}">
							<zero-markdown-view :markdown="item.content"></zero-markdown-view>
						</view>
						<!-- 免责声明 -->
						<view style="color: #999; font-size: 24rpx; margin: 10rpx 0 0 20rpx;">内容由大模型生成，仅供参考</view>
					</view>
				</view>
				<view class="body_r" v-if="item.role == 'user'">
					<view class="body_box">
						<!-- 用户消息时间 - 右对齐，在气泡上方 -->
						<view class="message-time message-time-right">{{ formatTime(item.createTime) }}</view>
						<view class="body_rjt">
							<u-icon name="play-right-fill" color="#F6F7FB" size="20"></u-icon>
						</view>
						<view class="body_rcon pdg">
							<!-- 显示文本 -->
							<zero-markdown-view v-if="item.content && item.type !== 'audio'" :markdown="item.content"></zero-markdown-view>
						</view>
					</view>
					<view class="body_rpic a">
						<image src="/static/head.png" mode="aspectFill"></image>
					</view>
				</view>
			</view>
		</view>
		<view class="body_l" v-if="loading" style="margin-left: 30rpx;" id="loading">
			<view class="body_lpic a">
				<image src="/static/aichat.png" mode=""></image>
			</view>
			<view class="body_box ">
				<view class="body_lcon pdg" style="display: flex;overflow-x: hidden;">
					<u-loading-icon :show="loading"></u-loading-icon>
					<view v-if="!typeingText" style="padding: 30rpx;">思考中...</view>
					<zero-markdown-view v-else style="padding: 0 20rpx;" :markdown="typeingText"></zero-markdown-view>
				</view>
			</view>
		</view>

		<view class="flooer">
			<view class="flooer_l">
				<u--textarea v-model="prompt" placeholder="请输入内容,开始体验与人工智能交流吧" border="none" autoHeight
					style="background-color: #F6F7FB;" :maxlength="256" holdKeyboard :showConfirmBar="false"
					:cursorSpacing="28"></u--textarea>
			</view>
			<view class="flooer_r pdg" @click="sendout">
				<view class="flooer_rpic a">
					<image src="/static/assistant/fasong.png" mode=""></image>
				</view>
			</view>
		</view>

		<view style="height: 108rpx;"></view>
	</view>
</template>

<script>
	import setting from "@/common/config";
	//markdown相关插件
	// import markdownFunc from '@/uni_modules/jo-markdown/components/jo-markdown/index.js';
	// #ifdef H5
	import axios from 'axios'

	// 引入Recorder.js核心库和mp3编码器
	import Recorder from 'recorder-core'
	import 'recorder-core/src/engine/mp3'
	import 'recorder-core/src/engine/mp3-engine'

	// 可选：引入波形可视化插件
	// import 'recorder-core/src/extensions/waveview'

	// #endif
	import {
		mapState
	} from "vuex"
	import alert from "../../uni_modules/uview-ui/libs/config/props/alert";
	var that;
	export default {
		data() {
			return {
				prompt: '',
				arr: [],
				timer: null,
				loading: false,
				chat_id: '',
				msgId: '',
				typeingText: "",
				typeingId: "",
				now_model: {},
				quickReplies: [], // 快捷回复选项
				appId: '', // 应用ID
				appName: '', // 应用名称
				appDesc: '', // 应用描述
				agentId: '', // 智能体ID（专业助理进入时携带）
				systemPrompt: '', // 系统提示词（创作大师/首页问题进入时可携带）
				autoSendPending: false, // 待自动发送（首页问题带入 inputText+autoSend 时触发）
				selectedImage: '', // 选中的图片临时路径
				currentChatId: '', // 当前对话的 chatId（一问一答使用相同的 chatId）
				isRecording: false, // 是否正在录音
				showRecordModal: false, // 显示录音弹窗
				recordDuration: 0, // 录音时长
				recordTimer: null, // 录音计时器
				recorderManager: null, // 录音管理器
				innerAudioContext: null, // 音频播放器
				// #ifdef H5
				h5Recorder: null, // H5录音器实例
				h5RecordStartTime: 0, // 录音开始时间戳
				h5RecordOpened: false, // 录音是否已打开
				// #endif
			}
		},
		computed: {
			...mapState(['config', 'num', 'userInfo'])
		},
		onLoad(options) {
		    let that = this;
			let userInfo = uni.getStorageSync('userInfo')
			let token = uni.getStorageSync('token')
			that.msgId = userInfo.userId
			console.log("msgId====",userInfo.userId)

			// 接收应用ID和名称
			if (options.appId) {
				that.appId = options.appId
				console.log("接收到应用ID:", that.appId)
			}
			if (options.appName) {
				that.appName = decodeURIComponent(options.appName)
				console.log("接收到应用名称:", that.appName)
			}
			// 智能体ID（专业助理进入时携带）
			if (options.agentId) {
				that.agentId = options.agentId
				console.log("接收到智能体ID:", that.agentId)
			}
			// 系统提示词（创作大师/首页问题进入时可携带）
			if (options.systemPrompt) {
				that.systemPrompt = decodeURIComponent(options.systemPrompt)
				console.log("接收到系统提示词:", that.systemPrompt)
			}
			// 首页问题带入的输入文本
			if (options.inputText) {
				that.prompt = decodeURIComponent(options.inputText)
				console.log("接收到输入文本:", that.prompt)
			}
			// 是否进入后自动发送（首页问题点击）
			if (options.autoSend && that.prompt) {
				that.autoSendPending = true
			}

			uni.setNavigationBarTitle({
				title: that.appName || "智能助手"
			})

			// 默认欢迎消息
			that.arr.push({
				role: 'assistant',
				content: '哈喽！我是您的智能助手,不管是生活里的小疑问，还是工作学习上想找点灵感,我都很乐意陪您一起琢磨。我会尽力提供有用的信息和小建议，今天想聊点什么呢？我已经准备好啦！',
				message_id: 'welcome'
			})

			let pong = '';

			// 构建 WebSocket URL 参数（只添加有值的参数，避免空字符串编码问题）
			const wsParams = [];
			wsParams.push("Authorization=Bearer " + encodeURIComponent(token));

			// 应用ID（重要：传递给后端）
			if (that.appId) {
				wsParams.push("appId=" + that.appId);
			}

			// 用户ID
			if (userInfo.userId) {
				wsParams.push("userId=" + userInfo.userId);
			}

			const wsUrl = setting.ws + "?" + wsParams.join("&");
			console.log("WebSocket连接URL:", wsUrl);

			uni.connectSocket({
				url: wsUrl
			});
			// 历史消息本次不接入（/system/message/listForUniapp 在 token 冻结时会 401 触发踢登录，暂不调用）
			// that.getMessages()
			uni.onSocketOpen(function(res) {
				console.log('chat页WebSocket连接已打开！');
				// 待自动发送（首页问题带入 inputText+autoSend）
				if (that.autoSendPending) {
					that.autoSendPending = false;
					that.$nextTick(() => that.sendout());
				}
			});
			uni.onSocketError(function(res) {
				console.log('websocket参数=========', wsUrl)
				console.log('WebSocket连接打开失败，请检查！',res);
			});
			uni.onSocketMessage(function(res) {
				console.log('收到服务器内容：===', res);

				// 处理结束标记
				if (res.data == "[DONE]") {
					that.loading = false;
					that.arr.push({
						role: 'assistant',
						content: that.typeingText,
						createTime: new Date().getTime()
					});
					that.$nextTick(() => {
						uni.pageScrollTo({
							scrollTop: 20000,
							duration: 100
						});
					});
					// 保存回复信息（由后端管理，前端不再主动保存）
					// that.sub(that.typeingText, "assistant");
					that.typeingText = '';
					return;
				}

				// 忽略空消息或空白消息
				if (!res.data || res.data.trim() === '') {
					return;
				}

				// 检查是否是纯文本错误消息（不是JSON格式）
				if (typeof res.data === 'string' && res.data.includes('错误')) {
					that.loading = false;
					// 显示错误消息
					that.arr.push({
						role: 'assistant',
						content: res.data,
						isError: true
					});
					that.$nextTick(() => {
						uni.pageScrollTo({
							scrollTop: 20000,
							duration: 100
						});
					});
					// 提示用户
					uni.showToast({
						title: res.data,
						icon: 'none',
						duration: 3000
					});
					return;
				}

				try {
					let json = JSON.parse(res.data)

					// 检查是否是JSON格式的错误消息
					if (json.data && typeof json.data === 'string' && json.data.includes('错误')) {
						that.loading = false;
						// 显示错误消息
						that.arr.push({
							role: 'assistant',
							content: json.data,
							isError: true
						});
						that.$nextTick(() => {
							uni.pageScrollTo({
								scrollTop: 20000,
								duration: 100
							});
						});
						// 提示用户
						uni.showToast({
							title: json.data,
							icon: 'none',
							duration: 3000
						});
						return;
					}

					// 正常的流式响应
					if (json.content) {
						that.typeingText += json.content
					}

					that.$nextTick(() => {
						uni.pageScrollTo({
							scrollTop: 20000,
							duration: 100
						});
					});
				} catch (error) {
					// JSON解析失败，静默忽略（可能是空内容或不完整的JSON）
					// 只在非空且非空白的情况下才记录错误
					if (res.data && res.data.trim() !== '') {
						console.warn('忽略无效的WebSocket消息:', res.data);
					}
					// 不做处理，可能是中间状态的数据或空内容
				}
			});
			// socket断开时通知后端改变登录状态
			uni.onSocketClose(function(res) {
				console.log('WebSocket 已关闭！');
			});
		},
		onUnload() {
			uni.closeSocket()
		},
		onShow() {
			that = this;
		},
		methods: {
			// 生成 UUID（用于 chatId）
			generateUUID() {
				return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
					const r = Math.random() * 16 | 0;
					const v = c === 'x' ? r : (r & 0x3 | 0x8);
					return v.toString(16);
				});
			},
			// 选择图片
			chooseImage() {
				uni.chooseImage({
					count: 1,
					sizeType: ['compressed'],
					sourceType: ['album', 'camera'],
					success: (res) => {
						console.log('选择的图片:', res.tempFilePaths[0])
						this.selectedImage = res.tempFilePaths[0]
						// 立即上传图片到服务器
						this.uploadImage(res.tempFilePaths[0])
					},
					fail: (err) => {
						console.error('选择图片失败:', err)
						uni.showToast({
							title: '选择图片失败',
							icon: 'none'
						})
					}
				})
			},
			// 上传图片到服务器
			async uploadImage(filePath) {
				const token = uni.getStorageSync('token')

				uni.showLoading({
					title: '上传中...',
					mask: true
				})

				try {
					const [error, res] = await uni.uploadFile({
						url: `${setting.base_url}/resource/oss/upload`,
						filePath: filePath,
						name: 'file',
						header: {
							'Authorization': `Bearer ${token}`
						}
					})

					uni.hideLoading()

					if (error) {
						console.error('上传失败:', error)
						uni.showToast({
							title: '图片上传失败',
							icon: 'none'
						})
						this.selectedImage = '' // 清空选中的图片
						return null
					}

					// 解析返回的数据
					const result = JSON.parse(res.data)
					console.log('上传响应:', result)

					if (result.code === 200 && result.data) {
						// 获取服务器返回的URL
						const uploadedUrl = result.data.url
						console.log('图片URL:', uploadedUrl)
						console.log('文件名:', result.data.fileName)
						console.log('OSS ID:', result.data.ossId)

						// 更新selectedImage为服务器返回的URL
						this.selectedImage = uploadedUrl

						uni.showToast({
							title: '上传成功',
							icon: 'success',
							duration: 1500
						})

						return uploadedUrl
					} else {
						console.error('上传失败:', result.msg)
						uni.showToast({
							title: result.msg || '上传失败',
							icon: 'none'
						})
						this.selectedImage = ''
						return null
					}
				} catch (err) {
					uni.hideLoading()
					console.error('上传异常:', err)
					uni.showToast({
						title: '上传失败',
						icon: 'none'
					})
					this.selectedImage = ''
					return null
				}
			},
			// 移除图片
			removeImage() {
				this.selectedImage = ''
			},
			// 预览图片
			previewImage(url) {
				uni.previewImage({
					urls: [url],
					current: url
				})
			},
			getMessages() {
				// 构建查询参数（传递 appId 确保每个应用的消息独立）
				const queryParams = {
					"userId": this.msgId,
					"pageSize": 10,
					"pageNum": 1
				}

				// 如果有 appId，添加到查询参数中
				if (this.appId) {
					queryParams.appId = this.appId
					console.log('查询消息，appId:', this.appId)
				}

				this.$request("/system/message/listForUniapp", "Get", queryParams, {'content-type': 'application/json'}).then((res) => {
					console.log(res);
					if (res.code == 200) {
						console.log("res.data====",res.rows)
						// 反转消息顺序：后端按时间倒序返回（最新的在前），需要反转为正序（最早的在前）
						const reversedRows = res.rows ? res.rows.reverse() : []

						// 初始化点赞点踩状态
						reversedRows.forEach(msg => {
							// 兼容驼峰和下划线命名
							const feedbackType = msg.feedbackType || msg.feedback_type
							console.log('消息反馈状态:', msg.id, 'feedbackType:', feedbackType)

							if (feedbackType === 1 || feedbackType === '1') {
								msg.liked = true
								msg.disliked = false
							} else if (feedbackType === 2 || feedbackType === '2') {
								msg.liked = false
								msg.disliked = true
							} else {
								msg.liked = false
								msg.disliked = false
							}
						})

						this.arr = this.arr.concat(reversedRows)
						this.$nextTick(() => {
							uni.pageScrollTo({
								scrollTop: 20000,
								duration: 100
							});
						});
						//uni.hideLoading()
					} else {
						this.$failToast('服务器繁忙，请稍后再试');
					}
				});
			},
			sendout() {
				const userInfo = uni.getStorageSync('userInfo');

				// 检查是否有内容或图片
				if (!this.prompt && !this.selectedImage) {
					this.$failToast("请输入内容或选择图片");
					return;
				}

				if (userInfo.num < 1) {
					this.$failToast("提问次数不足,请联系客服充值!");
					return;
				}

				// 生成新的 chatId（每次发送消息时生成，用于标识一组完整的对话）
				this.currentChatId = this.generateUUID();
				console.log('生成新的 chatId:', this.currentChatId);

				// 构建消息对象
				const messageData = {
					role: 'user',
					content: this.prompt || '',
					message_id: this.arr.length + 1,
					createTime: new Date().getTime()
				}

				// 如果有图片，添加图片URL
				if (this.selectedImage) {
					messageData.imageUrl = this.selectedImage
				}

				const wsMessage = {
					content: this.prompt || '',
					chatId: this.currentChatId
				}

				// 智能体对话（专业助理）：带上 agentId，后端按智能体配置解析模型/提示词/知识库
				if (this.agentId) {
					wsMessage.agentId = this.agentId
				}
				// 系统提示词（创作大师/首页问题）：后端拼到用户输入前
				if (this.systemPrompt) {
					wsMessage.systemPrompt = this.systemPrompt
				}

				// 如果有图片，添加 fileUrl 和 chatType
				if (this.selectedImage) {
					wsMessage.fileUrl = this.selectedImage  // 使用 fileUrl 而不是 imageUrl
					wsMessage.chatType = 1  // chatType = 1 表示图片文件
				}

				console.log('发送消息到WebSocket:', wsMessage)

				// 发送消息到WebSocket（JSON格式）
				uni.sendSocketMessage({
					data: JSON.stringify(wsMessage)
				});

				this.loading = true;
				this.arr.push(messageData);

				// 保存发送信息（由后端管理，前端不再主动保存）
				// this.sub(this.prompt || '', "user", this.selectedImage);

				let message = this.prompt;
				this.prompt = ""
				this.selectedImage = "" // 清空选中的图片

				this.$nextTick(() => {
					uni.pageScrollTo({
						selector: "#loading",
						duration: 100
					});
				});
			},
			copy(item) {
				uni.setClipboardData({
					data: item.content,
					success() {
						uni.showToast({
							title: '已复制到剪贴板',
							icon: 'success'
						})
					}
				})
			},
			goBack() {
				uni.navigateBack()
			},
			formatTime(timestamp) {
				if (!timestamp) return ''
				const date = new Date(timestamp)
				const now = new Date()
				const diff = now - date

				if (diff < 60000) return '刚刚'
				if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前'
				if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前'
				return date.toLocaleDateString()
			},
			selectQuickReply(reply) {
				this.prompt = reply
				this.quickReplies = []
			},
			// 点赞
			handleLike(item, index) {
				const that = this

				// 检查消息是否有ID（只有从后端返回的消息才有ID）
				if (!item.id) {
					uni.showToast({
						title: '该消息暂不支持反馈',
						icon: 'none',
						duration: 2000
					})
					return
				}

				// 如果已经点赞，取消点赞（传null表示取消反馈）
				if (item.liked) {
					// 暂不支持取消，可以根据需求实现
					uni.showToast({
						title: '已点赞',
						icon: 'none',
						duration: 1500
					})
					return
				}

				// 调用后端接口：点赞（feedbackType=1）
				that.$request(`/system/message/feedback/${item.id}/1`, 'PUT', {}, {
					'content-type': 'application/json'
				}).then((res) => {
					if (res.code === 200) {
						// 点赞成功，更新UI
						that.$set(that.arr[index], 'liked', true)
						that.$set(that.arr[index], 'disliked', false)
						that.$set(that.arr[index], 'feedbackType', 1)
						uni.showToast({
							title: '点赞成功',
							icon: 'success',
							duration: 1500
						})
					} else {
						uni.showToast({
							title: res.msg || '点赞失败',
							icon: 'none',
							duration: 2000
						})
					}
				}).catch((err) => {
					console.error('点赞失败:', err)
					uni.showToast({
						title: '点赞失败，请重试',
						icon: 'none',
						duration: 2000
					})
				})
			},
			// 点踩
			handleDislike(item, index) {
				const that = this

				// 检查消息是否有ID（只有从后端返回的消息才有ID）
				if (!item.id) {
					uni.showToast({
						title: '该消息暂不支持反馈',
						icon: 'none',
						duration: 2000
					})
					return
				}

				// 如果已经点踩，取消点踩
				if (item.disliked) {
					// 暂不支持取消，可以根据需求实现
					uni.showToast({
						title: '已点踩',
						icon: 'none',
						duration: 1500
					})
					return
				}

				// 调用后端接口：点踩（feedbackType=2）
				that.$request(`/system/message/feedback/${item.id}/2`, 'PUT', {}, {
					'content-type': 'application/json'
				}).then((res) => {
					if (res.code === 200) {
						// 点踩成功，更新UI
						that.$set(that.arr[index], 'disliked', true)
						that.$set(that.arr[index], 'liked', false)
						that.$set(that.arr[index], 'feedbackType', 2)
						uni.showToast({
							title: '已反馈',
							icon: 'success',
							duration: 1500
						})
					} else {
						uni.showToast({
							title: res.msg || '反馈失败',
							icon: 'none',
							duration: 2000
						})
					}
				}).catch((err) => {
					console.error('点踩失败:', err)
					uni.showToast({
						title: '反馈失败，请重试',
						icon: 'none',
						duration: 2000
					})
				})
			},
			// 播放/暂停语音
			handlePlayAudio(item, index) {
				const that = this

				// 如果正在播放，暂停
				if (item.playing) {
					that.$set(that.arr[index], 'playing', false)
					that.innerAudioContext.pause()
					console.log('暂停播放:', item.content)
				} else {
					// 停止其他正在播放的消息
					that.arr.forEach((msg, i) => {
						if (msg.playing && i !== index) {
							that.$set(that.arr[i], 'playing', false)
						}
					})

					// 停止当前播放
					that.innerAudioContext.stop()

					// 开始播放
					that.$set(that.arr[index], 'playing', true)

					// 调用文字转语音
					that.textToSpeech(item.content, index)
				}
			},

			// 文字转语音（TTS）
			textToSpeech(text, index) {
				const that = this

				// 过滤掉Markdown标记，只保留纯文本
				let plainText = text
					.replace(/[#*`_\[\]()]/g, '') // 移除Markdown符号
					.replace(/\n+/g, '。') // 换行替换为句号
					.trim()

				// 限制文本长度（避免太长）
				if (plainText.length > 500) {
					plainText = plainText.substring(0, 500) + '...'
				}

				if (!plainText) {
					uni.showToast({
						title: '没有可播放的内容',
						icon: 'none',
						duration: 2000
					})
					that.$set(that.arr[index], 'playing', false)
					return
				}

				uni.showLoading({
					title: '合成中...',
					mask: true
				})

				// 方案1: 使用微信小程序的语音合成插件
				// #ifdef MP-WEIXIN
				// 需要在manifest.json中配置微信同声传译插件
				// #endif

				// 方案2: 调用后端TTS接口
				that.$request('/system/speech/synthesize', 'POST', {
					text: plainText,
					userId: that.msgId,
					appId: that.appId,
					voiceId: 'female-tianmei', // 使用甜美女性音色
					speed: 1.0, // 正常语速
					outputFormat: 'url' // 返回URL格式
				}, {
					'content-type': 'application/json'
				}).then((res) => {
					uni.hideLoading()

					console.log('TTS响应:', res)

					// 根据文档，后端返回的字段是 audio，不是 audioUrl
					if (res.code === 200 && res.data && res.data.audio) {
						// 播放合成的语音
						that.innerAudioContext.src = res.data.audio
						that.innerAudioContext.play()

						console.log('开始播放语音:', res.data.audio)

						// 监听播放结束
						that.innerAudioContext.onEnded(() => {
							console.log('语音播放结束')
							that.$set(that.arr[index], 'playing', false)
						})

						// 监听播放错误
						that.innerAudioContext.onError((err) => {
							console.error('播放错误:', err)
							that.$set(that.arr[index], 'playing', false)
							uni.showToast({
								title: '播放失败',
								icon: 'none',
								duration: 2000
							})
						})
					} else {
						that.$set(that.arr[index], 'playing', false)
						uni.showToast({
							title: res.msg || '语音合成失败',
							icon: 'none',
							duration: 2000
						})
					}
				}).catch((err) => {
					uni.hideLoading()
					console.error('TTS请求失败:', err)
					that.$set(that.arr[index], 'playing', false)
					uni.showToast({
						title: '语音合成失败',
						icon: 'none',
						duration: 2000
					})
				})
			},

			// 播放录音文件
			playRecordedAudio(item, index) {
				const that = this

				// 如果正在播放，暂停
				if (item.audioPlaying) {
					that.$set(that.arr[index], 'audioPlaying', false)
					that.innerAudioContext.pause()
					console.log('暂停播放录音')
					return
				}

				// 停止其他正在播放的录音
				that.arr.forEach((msg, i) => {
					if (msg.audioPlaying && i !== index) {
						that.$set(that.arr[i], 'audioPlaying', false)
					}
					if (msg.playing && i !== index) {
						that.$set(that.arr[i], 'playing', false)
					}
				})

				// 停止当前播放
				that.innerAudioContext.stop()

				// 检查是否有音频URL
				if (!item.audioUrl) {
					uni.showToast({
						title: '音频文件不存在',
						icon: 'none',
						duration: 2000
					})
					return
				}

				// 开始播放
				that.$set(that.arr[index], 'audioPlaying', true)
				that.innerAudioContext.src = item.audioUrl
				that.innerAudioContext.play()

				console.log('播放录音:', item.audioUrl)

				// 监听播放结束
				that.innerAudioContext.onEnded(() => {
					console.log('录音播放结束')
					that.$set(that.arr[index], 'audioPlaying', false)
				})

				// 监听播放错误
				that.innerAudioContext.onError((err) => {
					console.error('录音播放错误:', err)
					that.$set(that.arr[index], 'audioPlaying', false)
					uni.showToast({
						title: '播放失败',
						icon: 'none',
						duration: 2000
					})
				})
			},

			// 初始化录音管理器
			initRecorderManager() {
				const that = this

				// #ifdef H5
				// H5环境检查是否支持录音
				if (typeof uni.getRecorderManager !== 'function') {
					console.warn('H5环境不支持 uni.getRecorderManager，录音功能将不可用')
					return
				}
				// #endif

				try {
					that.recorderManager = uni.getRecorderManager()

					// 录音开始事件
					that.recorderManager.onStart(() => {
						console.log('录音开始')
						that.isRecording = true
						that.showRecordModal = true
						that.recordDuration = 0

						// 开始计时
						that.recordTimer = setInterval(() => {
							that.recordDuration++
						}, 1000)
					})

					// 录音结束事件
					that.recorderManager.onStop((res) => {
						console.log('录音结束', res)
						that.isRecording = false
						that.showRecordModal = false

						// 清除计时器
						if (that.recordTimer) {
							clearInterval(that.recordTimer)
							that.recordTimer = null
						}

						// 录音时长太短
						if (that.recordDuration < 1) {
							uni.showToast({
								title: '录音时间太短',
								icon: 'none',
								duration: 2000
							})
							return
						}

						// 获取录音文件信息
						const tempFilePath = res.tempFilePath
						const duration = res.duration
						const fileSize = res.fileSize

						console.log('录音文件路径:', tempFilePath)
						console.log('录音时长:', duration, 'ms')
						console.log('文件大小:', fileSize, 'B')

						// 调用语音识别
						that.recognizeSpeech(tempFilePath)
					})

					// 录音错误事件
					that.recorderManager.onError((err) => {
						console.error('录音错误:', err)
						that.isRecording = false
						that.showRecordModal = false

						// 清除计时器
						if (that.recordTimer) {
							clearInterval(that.recordTimer)
							that.recordTimer = null
						}

						uni.showToast({
							title: '录音失败，请重试',
							icon: 'none',
							duration: 2000
						})
					})
				} catch (err) {
					console.error('初始化录音管理器失败:', err)
				}
			},

			// 初始化音频播放器
			initAudioContext() {
				this.innerAudioContext = uni.createInnerAudioContext()

				// 播放结束事件
				this.innerAudioContext.onEnded(() => {
					console.log('音频播放结束')
					// 更新所有消息的播放状态
					this.arr.forEach((item, index) => {
						if (item.playing) {
							this.$set(this.arr[index], 'playing', false)
						}
					})
				})

				// 播放错误事件
				this.innerAudioContext.onError((err) => {
					console.error('音频播放错误:', err)
					uni.showToast({
						title: '播放失败',
						icon: 'none',
						duration: 2000
					})
				})
			},

			// #ifdef H5
			/**
			 * 初始化H5录音器
			 */
			initH5Recorder() {
				const that = this

				console.log('初始化H5录音器...')

				// 直接初始化，因为已经通过import引入了Recorder
				if (typeof Recorder !== 'undefined') {
					console.log('Recorder 已通过import引入，直接初始化')
					that.initH5RecorderInstance()
				} else {
					console.error('Recorder 未正确引入，请检查import语句')
					uni.showModal({
						title: '录音功能不可用',
						content: 'Recorder库未正确引入，请联系开发者',
						showCancel: false
					})
				}
			},

			/**
			 * 创建H5录音器实例
			 */
			initH5RecorderInstance() {
				const that = this

				console.log('创建H5录音器实例...')

				// 直接使用Recorder创建实例（不再使用H5Recorder包装类）
				that.h5Recorder = Recorder({
					type: 'mp3',
					sampleRate: 16000,
					bitRate: 16,
					onProcess: function(buffers, powerLevel, bufferDuration, bufferSampleRate) {
						// bufferDuration: 录音时长(毫秒)
						// powerLevel: 音量百分比(0-100)
						that.recordDuration = Math.floor(bufferDuration / 1000)

						// 超过60秒自动停止
						if (that.recordDuration >= 60) {
							that.stopH5Record()
						}
					}
				})

				console.log('H5录音器初始化成功')
			},

			/**
			 * 开始H5录音
			 */
			async startH5Record() {
				const that = this

				// 检查录音器是否初始化
				if (!that.h5Recorder) {
					// 尝试重新初始化
					if (typeof Recorder !== 'undefined') {
						console.log('尝试初始化H5录音器')
						that.initH5RecorderInstance()
					}

					if (!that.h5Recorder) {
						uni.showModal({
							title: '录音功能不可用',
							content: 'Recorder未正确初始化，请刷新页面后重试',
							showCancel: false
						})
						return
					}
				}

				// 记录开始时间
				that.h5RecordStartTime = Date.now()
				that.h5RecordOpened = false

				// 标记正在打开录音
				that.isRecording = true
				that.showRecordModal = true
				that.recordDuration = 0

				console.log('准备打开H5录音...')

				// 打开录音并开始
				that.h5Recorder.open(() => {
					console.log('H5录音已打开')
					that.h5RecordOpened = true

					// 检查是否已经被取消（用户快速松开了）
					if (!that.isRecording) {
						console.log('录音已被取消，不开始录音')
						that.h5Recorder.close()
						that.h5RecordOpened = false
						return
					}

					// 开始录音
					console.log('开始录音')
					that.h5Recorder.start()
				}, (msg, isUserNotAllow) => {
					console.error('H5录音打开失败:', msg, isUserNotAllow)
					that.isRecording = false
					that.showRecordModal = false
					that.h5RecordOpened = false

					if (isUserNotAllow) {
						uni.showModal({
							title: '需要麦克风权限',
							content: '请在浏览器设置中允许使用麦克风',
							showCancel: false
						})
					} else {
						// 如果是"open被取消"，不显示错误提示
						if (msg && msg.includes('open被取消')) {
							console.log('录音打开被取消（正常情况）')
						} else {
							uni.showModal({
								title: '录音失败',
								content: msg || '录音失败，请重试',
								showCancel: false
							})
						}
					}
				})
			},

			/**
			 * 停止H5录音
			 */
			async stopH5Record() {
				const that = this

				if (!that.h5Recorder) {
					return
				}

				// 计算按下时长
				const pressDuration = Date.now() - that.h5RecordStartTime
				console.log('按下时长:', pressDuration + 'ms')

				// 如果按下时间太短（小于300ms），认为是误触
				if (pressDuration < 300) {
					console.log('按下时间太短，取消录音')
					that.isRecording = false
					that.showRecordModal = false

					// 如果录音已经打开，需要关闭
					if (that.h5RecordOpened) {
						that.h5Recorder.close()
						that.h5RecordOpened = false
					}

					uni.showToast({
						title: '按住说话',
						icon: 'none',
						duration: 1000
					})
					return
				}

				// 如果录音还没打开，等待一下
				if (!that.h5RecordOpened) {
					console.log('录音还未打开，等待500ms...')
					await new Promise(resolve => setTimeout(resolve, 500))
				}

				// 再次检查是否已打开
				if (!that.h5RecordOpened) {
					console.log('录音打开超时，取消录音')
					that.isRecording = false
					that.showRecordModal = false
					return
				}

				// 标记停止录音
				that.isRecording = false
				that.showRecordModal = false

				// 停止录音
				that.h5Recorder.stop((blob, duration) => {
					console.log('H5录音成功', blob, duration + 'ms')

					// 录音时长太短（小于1秒）
					if (duration < 1000) {
						uni.showToast({
							title: '录音时间太短',
							icon: 'none'
						})
						that.h5Recorder.close()
						that.h5RecordOpened = false
						return
					}

					// 播放录音
					that.playH5Recording(blob, duration)

					// 关闭录音
					that.h5Recorder.close()
					that.h5RecordOpened = false
				}, (msg) => {
					console.error('H5录音失败:', msg)

					// 如果是"未开始录音"错误，不显示提示（正常情况）
					if (msg && msg.includes('未开始录音')) {
						console.log('录音未开始就被停止（正常情况，用户快速松开了）')
					} else {
						uni.showToast({
							title: '录音失败',
							icon: 'none'
						})
					}

					that.h5Recorder.close()
					that.h5RecordOpened = false
				})
			},

			/**
			 * H5上传音频Blob到OSS
			 */
			async uploadH5AudioBlob(blob) {
				const that = this
				const token = uni.getStorageSync('token')

				uni.showLoading({
					title: '上传中...',
					mask: true
				})

				try {
					// 将Blob转换为File
					const file = new File([blob], `recording_${Date.now()}.mp3`, {
						type: 'audio/mp3'
					})

					// 创建FormData
					const formData = new FormData()
					formData.append('file', file)

					// 获取正确的baseUrl
					const baseUrl = that.config?.baseUrl || setting.base_url
					console.log('H5音频上传地址:', baseUrl + '/resource/oss/upload')

					// 使用axios上传（H5环境）
					const response = await axios.post(baseUrl + '/resource/oss/upload', formData, {
						headers: {
							'Content-Type': 'multipart/form-data',
							'Authorization': 'Bearer ' + token
						}
					})

					uni.hideLoading()

					console.log('H5音频上传响应:', response.data)

					if (response.data.code === 200 && response.data.data) {
						const uploadedUrl = response.data.data.url
						console.log('H5音频URL:', uploadedUrl)

						uni.showToast({
							title: '上传成功',
							icon: 'success',
							duration: 1500
						})

						return uploadedUrl
					} else {
						console.error('H5音频上传失败:', response.data.msg)
						uni.showToast({
							title: response.data.msg || '上传失败',
							icon: 'none'
						})
						return null
					}
				} catch (error) {
					uni.hideLoading()
					console.error('H5音频上传异常:', error)
					uni.showToast({
						title: '上传失败',
						icon: 'none'
					})
					return null
				}
			},

			/**
			 * 播放H5录音 - 修改为上传后发送到对话
			 */
			async playH5Recording(blob, duration) {
				const that = this

				// 先上传音频文件到OSS
				const audioUrl = await that.uploadH5AudioBlob(blob)

				if (!audioUrl) {
					uni.showToast({
						title: '音频上传失败',
						icon: 'none',
						duration: 2000
					})
					return
				}

				// 生成新的 chatId
				that.currentChatId = that.generateUUID()
				console.log('H5录音生成新的 chatId:', that.currentChatId)

				// 构建消息对象（用于显示在聊天列表）
				const messageData = {
					role: 'user',
					content: '[语音消息]',
					type: 'audio',
					audioUrl: audioUrl,
					duration: duration,
					message_id: that.arr.length + 1,
					createTime: new Date().getTime()
				}

				// 构建发送到WebSocket的数据
				const wsMessage = {
					content: '[语音消息]',
					fileUrl: audioUrl,  // 使用 fileUrl 而不是 imageUrl
					chatType: 2,  // chatType = 2 表示语音文件
					chatId: that.currentChatId
				}

				console.log('发送H5语音消息到WebSocket:', wsMessage)

				// 发送消息到WebSocket
				uni.sendSocketMessage({
					data: JSON.stringify(wsMessage)
				})

				that.loading = true
				that.arr.push(messageData)

				that.$nextTick(() => {
					uni.pageScrollTo({
						selector: "#loading",
						duration: 100
					})
				})
			},
			// #endif

			// 开始录音
			startRecord() {
				const that = this

				// 立即设置录音状态，让图标立即响应
				that.isRecording = true
				that.showRecordModal = true

				// #ifdef H5
				// H5环境暂不支持录音功能
				that.isRecording = false
				that.showRecordModal = false
				uni.showModal({
					title: '录音功能不可用',
					content: 'H5环境暂不支持录音功能，请在微信小程序或App中使用以获得完整体验',
					confirmText: '我知道了',
					showCancel: false
				})
				return
				// #endif

				// #ifndef H5
				// 检查录音管理器是否已初始化
				if (!that.recorderManager) {
					that.isRecording = false
					that.showRecordModal = false
					uni.showModal({
						title: '录音功能不可用',
						content: '录音管理器初始化失败，请重启应用后重试',
						showCancel: false
					})
					return
				}


				// 小程序和App环境需要先检查权限
				uni.getSetting({
					success(res) {
						if (res.authSetting['scope.record']) {
							// 已授权，直接开始录音
							that.recorderManager.start({
								duration: 60000, // 最长录音时长60秒
								sampleRate: 16000, // 采样率
								numberOfChannels: 1, // 录音通道数
								encodeBitRate: 96000, // 编码码率
								format: 'mp3', // 音频格式
								frameSize: 50 // 指定帧大小
							})
						} else if (res.authSetting['scope.record'] === false) {
							// 已拒绝授权，引导用户到设置页面
							that.isRecording = false
							that.showRecordModal = false
							uni.showModal({
								title: '需要录音权限',
								content: '请在设置中允许使用录音功能',
								success(modalRes) {
									if (modalRes.confirm) {
										uni.openSetting({
											success(settingRes) {
												if (settingRes.authSetting['scope.record']) {
													uni.showToast({
														title: '授权成功，请重试',
														icon: 'success'
													})
												}
											}
										})
									}
								}
							})
						} else {
							// 未授权，请求授权
							uni.authorize({
								scope: 'scope.record',
								success() {
									// 授权成功，开始录音
									that.recorderManager.start({
										duration: 60000,
										sampleRate: 16000,
										numberOfChannels: 1,
										encodeBitRate: 96000,
										format: 'mp3',
										frameSize: 50
									})
								},
								fail() {
									// 授权失败
									that.isRecording = false
									that.showRecordModal = false
									uni.showToast({
										title: '需要录音权限',
										icon: 'none',
										duration: 2000
									})
								}
							})
						}
					},
					fail() {
						// 获取设置失败，尝试直接开始录音
						that.recorderManager.start({
							duration: 60000,
							sampleRate: 16000,
							numberOfChannels: 1,
							encodeBitRate: 96000,
							format: 'mp3',
							frameSize: 50
						})
					}
				})
				// #endif
			},

			// 结束录音
			endRecord() {
				if (this.isRecording) {
					this.recorderManager.stop()
				}
			},

			// 上传音频文件到OSS（参考图片上传逻辑）
			async uploadAudio(tempFilePath) {
				const that = this
				const token = uni.getStorageSync('token')

				uni.showLoading({
					title: '上传中...',
					mask: true
				})

				try {
					const [error, res] = await uni.uploadFile({
						url: `${setting.base_url}/resource/oss/upload`,
						filePath: tempFilePath,
						name: 'file',
						header: {
							'Authorization': `Bearer ${token}`
						}
					})

					uni.hideLoading()

					if (error) {
						console.error('音频上传失败:', error)
						uni.showToast({
							title: '音频上传失败',
							icon: 'none'
						})
						return null
					}

					// 解析返回的数据
					const result = JSON.parse(res.data)
					console.log('音频上传响应:', result)

					if (result.code === 200 && result.data) {
						// 获取服务器返回的URL
						const uploadedUrl = result.data.url
						console.log('音频URL:', uploadedUrl)
						console.log('文件名:', result.data.fileName)
						console.log('OSS ID:', result.data.ossId)

						uni.showToast({
							title: '上传成功',
							icon: 'success',
							duration: 1500
						})

						return uploadedUrl
					} else {
						console.error('音频上传失败:', result.msg)
						uni.showToast({
							title: result.msg || '上传失败',
							icon: 'none'
						})
						return null
					}
				} catch (err) {
					uni.hideLoading()
					console.error('音频上传异常:', err)
					uni.showToast({
						title: '上传失败',
						icon: 'none'
					})
					return null
				}
			},

			// 语音识别（转文字）- 修改为先上传音频，然后发送到对话
			async recognizeSpeech(tempFilePath) {
				const that = this

				// 先上传音频文件到OSS
				const audioUrl = await that.uploadAudio(tempFilePath)

				if (!audioUrl) {
					uni.showToast({
						title: '音频上传失败',
						icon: 'none',
						duration: 2000
					})
					return
				}

				// 生成新的 chatId
				that.currentChatId = that.generateUUID()
				console.log('录音生成新的 chatId:', that.currentChatId)

				// 构建消息对象（用于显示在聊天列表）
				const messageData = {
					role: 'user',
					content: '[语音消息]',
					type: 'audio',
					audioUrl: audioUrl,
					message_id: that.arr.length + 1,
					createTime: new Date().getTime()
				}

				// 构建发送到WebSocket的数据
				const wsMessage = {
					content: '[语音消息]',
					fileUrl: audioUrl,  // 使用 fileUrl 而不是 imageUrl
					chatType: 2,  // chatType = 2 表示语音文件
					chatId: that.currentChatId
				}

				console.log('发送语音消息到WebSocket:', wsMessage)

				// 发送消息到WebSocket
				uni.sendSocketMessage({
					data: JSON.stringify(wsMessage)
				})

				that.loading = true
				that.arr.push(messageData)

				that.$nextTick(() => {
					uni.pageScrollTo({
						selector: "#loading",
						duration: 100
					})
				})
			}
		}
	}
</script>

<style>
	/*每个页面公共css */
	@import '../../components/css/index.css';
</style>

<style lang="scss" scoped>
	/* 引入分离的样式文件 */
	@import './index.scss';
</style>
