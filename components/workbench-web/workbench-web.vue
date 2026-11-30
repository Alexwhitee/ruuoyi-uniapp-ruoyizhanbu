<template>
	<view class="workbench-entry">
		<!-- #ifndef H5 -->
		<web-view v-if="src" :src="src" />
		<!-- #endif -->
		<view v-if="!src" class="workbench-message">请先配置排盘工作台地址，再重新打开。</view>
		<!-- #ifdef H5 -->
		<view v-else class="workbench-message"><button @click="openInBrowser">{{ entry === 'register' ? '打开账号注册' : '打开排盘工作台' }}</button></view>
		<!-- #endif -->
	</view>
</template>

<script>
import setting from '@/common/config'
import { workbenchUrl } from '@/common/workbench-link'

export default {
	props: { entry: { type: String, default: 'workbench' } },
	computed: {
		src() { return workbenchUrl(setting.workbench_origin, this.entry) }
	},
	mounted() { this.openInBrowser() },
	methods: {
		openInBrowser() {
			// #ifdef H5
			if (this.src) window.location.replace(this.src)
			// #endif
		}
	}
}
</script>

<style scoped>
.workbench-entry { min-height:100vh; background:#f5f3ee; }
.workbench-message { padding:72rpx 30rpx; color:#254638; text-align:center; }
</style>
