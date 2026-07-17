<template>
	<view class="page">
		<view class="group">
			<view class="group_2">
				<!-- 订阅按钮 -->
				<view class="top-row">
					<view class="section">
						<image src="/static/assistant/diingyue.png" class="image_5" mode="aspectFit" />
						<text class="text ml-5">订阅</text>
					</view>
					<view class="right-section">
						<view class="action-icons">
							<image src="/static/assistant/shuaxin.png" class="image_4" mode="aspectFit" />
							<image src="/static/assistant/guanbi.png" class="image_4 ml-12" mode="aspectFit" />
						</view>
						<image src="/static/assistant/zhushou.png" class="image_6" mode="aspectFit" />
					</view>
				</view>

				<!-- 提示文字 -->
				<text class="font text_2 mt-15">{{appDesc}}</text>
			</view>

			<!-- 功能列表 -->
			<view class="list">
				<!-- 美食烹饪 -->
				<view class="list-item mt-16">
					<view class="category-header">
						<image src="/static/assistant/biaoti.png" class="image_7" mode="aspectFit" />
						<text class="font text_3 ml-9">美食烹饪</text>
					</view>
					<view class="question-item mt-28" @click="navigateToChat('怎么做莲藕排骨汤？')">
						<text class="font_2 text_4">怎么做莲藕排骨汤？</text>
						<image src="/static/assistant/jiantou.png" class="image_8" mode="aspectFit" />
					</view>
					<view class="question-item mt-28" @click="navigateToChat('怎么做番茄炒蛋？')">
						<text class="font_2 text_5">怎么做番茄炒蛋？</text>
						<image src="/static/assistant/jiantou.png" class="image_8" mode="aspectFit" />
					</view>
				</view>

				<!-- 工作问题 -->
				<view class="list-item mt-16">
					<view class="category-header">
						<image src="/static/assistant/biaoti.png" class="image_9" mode="aspectFit" />
						<text class="font ml-9">工作问题</text>
					</view>
					<view class="question-item mt-28" @click="navigateToChat('帮我写一份年度总结？')">
						<text class="font_2 text_6">帮我写一份年度总结？</text>
						<image src="/static/assistant/jiantou.png" class="image_8" mode="aspectFit" />
					</view>
					<view class="question-item mt-28" @click="navigateToChat('产品运营周报怎么写？')">
						<text class="font_2 text_7">产品运营周报怎么写？</text>
						<image src="/static/assistant/jiantou.png" class="image_8" mode="aspectFit" />
					</view>
				</view>
			</view>
		</view>

		<!-- 底部输入区域 -->
		<view class="section_2">
			<view class="group_3">
				<input
					class="font_2 text_8 input-field"
					v-model="inputText"
					placeholder="有什么想问我的呢？"
					@confirm="sendMessage"
					confirm-type="send"
				/>
				<image
					class="image_4 send-btn"
					src="/static/assistant/fasong.png"
					mode="aspectFit"
					@click="sendMessage"
				/>
			</view>
		</view>
	</view>
</template>

<script>
export default {
	data() {
		return {
			inputText: '',
			appDesc: '你可以这样问我...'
		}
	},
	methods: {
		navigateToChat(textContent) {
			// 导航到聊天页面，将文字内容带入输入框并自动发送
			uni.navigateTo({
				url: `/pages/index/index?inputText=${encodeURIComponent(textContent)}&autoSend=true&appId=&appName=`
			})
		},
		sendMessage() {
			if (this.inputText.trim()) {
				console.log('发送消息:', this.inputText)
				// 导航到聊天页面，并自动发送消息
				uni.navigateTo({
					url: `/pages/index/index?inputText=${encodeURIComponent(this.inputText)}&autoSend=true&appId=&appName=`
				})
				this.inputText = ''
			}
		}
	}
}
</script>

<style lang="scss" scoped>
.ml-5 { margin-left: 10rpx; }
.mt-15 { margin-top: 30rpx; }
.ml-9 { margin-left: 18rpx; }
.mt-16 { margin-top: 32rpx; }
.mt-28 { margin-top: 56rpx; }
.ml-12 { margin-left: 24rpx; }

.page {
	background-color: #f7f7f7;
	width: 100%;
	overflow-y: auto;
	overflow-x: hidden;
	min-height: 100vh;
	padding-bottom: 0;
}

.nav-icons {
	display: flex;
	justify-content: flex-end;
	align-items: center;
	padding: 8rpx 32rpx 0;
}

.image { width: 34rpx; height: 22rpx; }
.image_2 { width: 30rpx; height: 22rpx; }
.image_3 { width: 48rpx; height: 23rpx; }

.group { padding: 8rpx 32rpx 28rpx; }
.group_2 { margin-top: 12rpx; }
.top-row { display: flex; align-items: flex-start; justify-content: space-between; }
.section { margin-top: 8rpx; padding: 4rpx; background-color: #ffffff; border-radius: 76rpx; overflow: hidden; width: 144rpx; height: 64rpx; display: flex; align-items: center; }
.image_5 { border-radius: 44rpx; width: 56rpx; height: 56rpx; }
.text { color: #010204; font-size: 28rpx; font-family: HarmonyOSSansSC; line-height: 25rpx; }
.right-section { flex: 1; margin-left: 128rpx; display: flex; flex-direction: column; }
.action-icons { display: flex; justify-content: flex-end; align-items: center; }
.image_4 { border-radius: 24rpx; width: 80rpx; height: 80rpx; }
.image_6 { border-radius: 172rpx; width: 240rpx; height: 180rpx; align-self: flex-start; margin-left: -68rpx; }
.font { font-size: 36rpx; font-family: HarmonyOSSansSC; line-height: 34rpx; font-weight: 700; color: #010204; }
.text_2 { line-height: 33rpx; font-weight: unset; text-align: center; display: block; }
.list { margin-top: 30rpx; }
.list-item { padding: 32rpx; background-color: #ffffff; border-radius: 24rpx; margin-bottom: 32rpx; }
.category-header {
  display: flex;
  align-items: center;
  cursor: pointer;
  user-select: none;
  transition: opacity 0.2s;
  position: relative;
  z-index: 1;

  > * {
    pointer-events: none;
  }

  &:active {
    opacity: 0.7;
  }
}
.image_7 { width: 48rpx; height: 48rpx; }
.text_3 { line-height: 35rpx; }
.font_2 { font-size: 32rpx; font-family: HarmonyOSSansSC; line-height: 30rpx; color: #010204; }
.question-item { display: flex; justify-content: space-between; align-items: center; }
.text_4, .text_5, .text_6, .text_7 { line-height: 30rpx; }
.image_8 { width: 32rpx; height: 32rpx; }
.image_9 { width: 48rpx; height: 48rpx; }
.section_2 { padding: 24rpx 0; background-color: #f7f7f7; border-radius: 56rpx 56rpx 0 0; margin-bottom: 0; }
.group_3 { margin: 0 32rpx; padding: 12rpx 28rpx 12rpx 32rpx; border-radius: 32rpx; border: solid 2rpx #010204; display: flex; justify-content: space-between; align-items: center; background-color: #ffffff; }
.text_8 { color: #a1a1a1; }
.input-field { flex: 1; border: none; outline: none; background: transparent; color: #010204; font-size: 28rpx; &::placeholder { color: #a1a1a1; } }
.send-btn { cursor: pointer; &:active { opacity: 0.7; } }
</style>
