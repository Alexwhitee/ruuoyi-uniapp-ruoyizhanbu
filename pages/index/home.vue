<template>
	<view class="flex-col page">
		<!-- 顶部横幅区域 -->
		<view class="flex-row justify-end section section-bg"></view>
		<button class="workbench-link" @click="openWorkbench">排盘工作台 · 六种技法 <text>↗</text></button>

		<!-- 导航标签区 -->
		<view class="flex-row relative section_2">
			<view class="flex-row items-end self-center category-wrapper">
				<view class="flex-col justify-start items-end relative group_2" @click="selectCategory('全部', 0)">
					<image src='/static/zhuanye/tag.png' mode="aspectFill" class="image_4"></image>
					<text class="text pos" :class="{ 'active-category': selectedCategoryIndex === 0 }">全部</text>
				</view>
				<view v-for="(category, index) in categories" :key="index" class="category-item" @click="selectCategory(category, index + 1)">
					<text class="font" :class="[index === 0 ? 'text_2 ml-17' : 'text_3 ml-27', { 'active-category': selectedCategoryIndex === index + 1 }]">{{ category }}</text>
				</view>
			</view>
		</view>

		<!-- 应用卡片容器 -->
		<view class="flex-col relative group_3 view">
			<!-- 加载中状态 -->
			<view v-if="loading" class="loading-container">
				<u-loading-icon :show="loading"></u-loading-icon>
				<view class="loading-text">加载中...</view>
			</view>

			<!-- 应用列表 - 2列布局 - 动态渲染所有应用 -->
			<view v-else-if="appList.length > 0" class="cards-wrapper">
				<!-- 动态循环渲染所有应用行 -->
				<view
					v-for="(rowIndex) in Math.ceil(appList.length / 2)"
					:key="rowIndex"
					class="flex-row cards-row"
					:class="{ 'mt-48': rowIndex > 1 }"
				>
					<!-- 每行2列 -->
					<view
						v-for="(app, index) in appList.slice((rowIndex - 1) * 2, rowIndex * 2)"
						:key="app.id"
						class="flex-col section-card"
						:class="{ 'ml-15': index === 1 }"
						@click="startConsultation(app)"
					>
						<image
							class="shrink-0 self-center image_5"
							:src="app.appIconUrl || '/static/head.png'"
							mode="aspectFill"
						></image>
						<text class="self-center font_2 card-title">{{app.appName.substring(0, 6)}}</text>
						<!-- 标签组 -->
						<view class="flex-row justify-evenly self-stretch group_4">
							<view class="flex-col justify-start items-center text-wrapper">
								<text class="font_4">智能</text>
							</view>
							<view class="flex-col justify-start items-center text-wrapper">
								<text class="font_4">专业</text>
							</view>
						</view>

						<!-- 操作按钮 -->
						<view class="flex-col justify-start items-center self-stretch text-wrapper_3">
							<text class="font_5 btn-text">开始</text>
						</view>
					</view>
				</view>
			</view>

			<!-- 空状态 -->
			<view v-else class="empty-container">
				<view class="empty-text">暂无可用应用</view>
			</view>

			<view style="margin-bottom: 20rpx;"></view>
		</view>
	</view>
</template>

<script>
	import {
		mapState
	} from 'vuex';
	import setting from "@/common/config";
	import { request } from "@/common/index";

	export default {
		data() {
			return {
				appList: [],
				allAppList: [],
				categories: [],
				loading: false,
				selectedCategoryIndex: 0,
				selectedCategory: null
			}
		},
		computed: {
			...mapState(['config', 'num', 'userInfo', 'token', 'main_model'])
		},
		onLoad() {
			this.fetchAgentList()
		},
		onShow() {
			// 每次回到页面刷新，便于管理端新增/启用智能体后及时可见
			this.fetchAgentList()
		},
		onShareAppMessage() {
			console.log('转发+1')
		},
		methods: {
			openWorkbench() { uni.navigateTo({ url: '/pages/workbench/index' }) },
			// 拉取启用状态的智能体列表（后端 /agent/agent/agentOptions，无需权限校验）
			async fetchAgentList() {
				this.loading = true
				try {
					const res = await request('/agent/agent/agentOptions', 'GET')
					if (res && res.code === 200) {
						// 将 AgentVo 映射为卡片渲染所需的 app 结构
						const list = (res.data || []).map(agent => ({
							id: agent.id,
							appId: agent.id,
							agentId: agent.id,
							appName: agent.agentName || '未命名',
							appDesc: agent.agentDescribe || '',
							appIconUrl: agent.agentShow || '',
							modelId: agent.modelId,
							modelName: agent.modelName,
							enableThinking: agent.enableThinking
						}))
						this.allAppList = list
						this.appList = list
						console.log('智能体列表加载成功:', this.appList)
					} else {
						uni.showToast({
							title: (res && res.msg) || '获取智能体列表失败',
							icon: 'none'
						})
					}
				} catch (error) {
					console.error('获取智能体列表失败:', error)
					uni.showToast({
						title: (error && error.msg) || '网络请求失败',
						icon: 'none'
					})
				} finally {
					this.loading = false
				}
			},
			selectCategory(categoryName, index) {
				this.selectedCategoryIndex = index
				this.selectedCategory = categoryName === '全部' ? null : categoryName
				// 智能体暂无分类，"全部"显示全部
				if (categoryName === '全部') {
					this.appList = this.allAppList
				}
			},
			startConsultation(app) {
				// 智能体直接跳转到对话页面，带 agentId（后端 /chat/send 据此解析智能体配置）
				let url = `./index?agentId=${app.agentId}&appId=${app.id}&appName=${encodeURIComponent(app.appName)}&appIconUrl=${encodeURIComponent(app.appIconUrl || '')}`
				if (app.appDesc) {
					url += `&appDesc=${encodeURIComponent(app.appDesc)}`
				}
				uni.navigateTo({ url })
			},
			showDeveloping() {
				uni.showModal({
					title: '提示',
					content: '该功能正在开发中，敬请期待...',
					showCancel: false
				})
			}
		}
	}
</script>
<style>
	/*每个页面公共css */
	@import url("@/static/style/color-ui.css");
</style>

<style lang="scss">
.workbench-link { display:flex; justify-content:space-between; align-items:center; margin:0 24rpx 24rpx; padding:8rpx 22rpx; border-radius:14rpx; background:#254638; color:#fff9eb; font-size:28rpx; text-align:left; }
	/* Flex 布局工具类 */
	.flex-col {
		display: flex;
		flex-direction: column;
	}

	.flex-row {
		display: flex;
		flex-direction: row;
	}

	.justify-end {
		justify-content: flex-end;
	}

	.justify-evenly {
		justify-content: space-evenly;
	}

	.justify-start {
		justify-content: flex-start;
	}

	.items-center {
		align-items: center;
	}

	.items-end {
		align-items: flex-end;
	}

	.self-center {
		align-self: center;
	}

	.self-start {
		align-self: flex-start;
	}

	.self-stretch {
		align-self: stretch;
	}

	.shrink-0 {
		flex-shrink: 0;
	}

	.relative {
		position: relative;
	}

	/* Margin 工具类 */
	.ml-5 {
		margin-left: 0.5rem;
	}

	.ml-15 {
		margin-left: 1.5rem;
	}

	.ml-17 {
		margin-left: 1.7rem;
	}

	.ml-27 {
		margin-left: 2.7rem;
	}

	.mt-48 {
		margin-top: 3rem;
	}

	/* 页面容器 */
	.page {
		background-color: #f7f7f7;
		height: 100%;
		width: 100%;
		overflow-y: auto;
		overflow-x: hidden;
	}

	/* 顶部横幅区 */
	.section {
		padding: 1.13rem 1rem 13.25rem;
		background-size: 100% 100%;
		background-repeat: no-repeat;
	}

	.section-bg {
		background-image: url('/static/zhuanye/bg.png');
		background-size: 100% 100%;
		background-repeat: no-repeat;
		background-position: center;
	}

	.image {
		width: 1.06rem;
		height: 0.69rem;
	}

	.image_2 {
		width: 0.94rem;
		height: 0.69rem;
	}

	.image_3 {
		width: 1.5rem;
		height: 0.71rem;
	}

	/* 导航标签区 */
	.section_2 {
		margin-top: -2.69rem;
		padding: 0.94rem 0 12.13rem 1rem;
		background-color: #f7f7f7;
		border-radius: 1.75rem 1.75rem 0rem 0rem;
	}

	.group {
		width: 8.09rem;
	}

	.group_2 {
		width: 2.97rem;
	}

	.image_4 {
		width: 1.88rem;
		height: 1.5rem;
	}

	.text {
		color: #010204;
		font-size: 1.13rem;
		font-weight: 700;
		line-height: 1.05rem;
	}

	.pos {
		position: absolute;
		left: 0;
		bottom: 0;
	}

	.font {
		font-size: 1rem;
		line-height: 0.94rem;
		font-weight: 700;
		color: #717075;
	}

	.text_2 {
		line-height: 0.94rem;
	}

	.text_3 {
		margin-top: 0.5rem;
		line-height: 0.93rem;
	}

	.text_4 {
		margin-top: 0.5rem;
		line-height: 0.95rem;
	}

	/* 卡片容器 */
	.group_3 {
		padding: 0 1rem;
	}

	.view {
		margin-top: -8.88rem;
	}

	.cards-wrapper {
		display: flex;
		flex-direction: column;
		width: 100%;
	}

	.cards-row {
		width: 100%;
		gap: 1rem;
	}

	/* 卡片样式 */
	.section-card {
		padding: 0 1.5rem 1rem;
		flex: 0 1 calc(42% - 0.5rem);
		background-color: #ffffff;
		border-radius: 0.75rem;
		height: 10.75rem;
	}

	.image_5 {
		margin-top: -2rem;
		border-radius: 2.88rem;
		width: 4rem;
		height: 4rem;
	}

	.font_2 {
		font-size: 0.9rem;
		line-height: 0.94rem;
		font-weight: 700;
		color: #000000;
	}

	.card-title {
		margin-top: 0.88rem;
		line-height: 0.94rem;
	}

	.font_3 {
		font-size: 0.69rem;
		line-height: 0.64rem;
		color: #a1a1a1;
	}

	.card-desc {
		margin-top: 0.5rem;
		font-size: 0.75rem;
		line-height: 0.7rem;
	}

	.group_4 {
		margin-top: 0.63rem;
		padding: 0 0.5rem;
	}

	/* 标签样式 */
	.text-wrapper {
		padding: 0.25rem 0;
		background-color: #ffa1130f;
		border-radius: 1.5rem;
		width: 2.38rem;
		height: 1.13rem;
	}

	.font_4 {
		font-size: 0.69rem;
		line-height: 0.64rem;
		color: #ffa113;
	}

	/* 按钮样式 */
	.text-wrapper_3 {
		padding: 0.63rem 0;
		background-image: linear-gradient(180deg, #e0ff38 0%, #f7fb66 100%);
		border-radius: 0.5rem;
		margin: 0.94rem 0.25rem 0;
	}

	.font_5 {
		font-size: 0.88rem;
		line-height: 0.81rem;
		color: #010204;
	}

	.btn-text {
		line-height: 0.81rem;
	}

	/* 加载和空状态 */
	.loading-container {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 80rpx 0;
	}

	.loading-text {
		margin-top: 20rpx;
		font-size: 28rpx;
		color: #999;
	}

	.empty-container {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 80rpx 0;
	}

	.empty-text {
		margin-top: 20rpx;
		font-size: 28rpx;
		color: #999;
	}

	/* 分类项目样式 */
	.category-wrapper {
		width: 100% !important;
		flex-wrap: nowrap;
		overflow-x: auto;
	}

	.category-item {
		cursor: pointer;
		transition: all 0.3s ease;
		white-space: nowrap;
		display: flex;
		align-items: center;
		flex-shrink: 0;
	}

	.active-category {
		color: #ffa113 !important;
		font-weight: 700;
	}
</style>
