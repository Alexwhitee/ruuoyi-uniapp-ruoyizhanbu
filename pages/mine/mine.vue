<template>
  <view class="flex-col page">
    <view class="flex-col group">
      <view class="flex-col section">
        <view class="flex-col">
          <!-- 未登录状态 -->
          <view v-if="!isLogin" class="flex-row justify-between items-center group_2" @click="handleLoginClick">
            <view class="flex-row items-center">
              <image
                  class="image_4"
                  src="/static/head.png"
              />
              <view class="flex-col items-center ml-13">
                <text class="text">点击登录</text>
                <text class="font text_2 mt-9">您还没登录呢~</text>
              </view>
            </view>

          </view>
          <!-- 已登录状态 -->
          <view v-else class="flex-row justify-between items-center group_2">
            <view class="flex-row items-center">
              <image
                  class="image_4"
                  :src="userAvatar || '/static/head.png'"
              />
              <view class="flex-col items-center ml-13">
                <text class="text">{{ userName }}</text>
              </view>
            </view>
            <image
                class="image_5"
                src="/static/icon/fangxiang.png"
            />
          </view>
          <view class="flex-col section_2">
            <text class="self-start text_4">升级解锁全部功能</text>
            <view class="flex-col justify-start items-center self-end relative text-wrapper" @click="showDeveloping">
              <text class="font text_3">立即解锁</text>
            </view>
          </view>
        </view>
      </view>
      <view class="flex-col justify-start relative section_3">
        <view class="flex-row justify-between section_4">
          <view class="flex-col items-center self-center" @click="showDeveloping">
            <image
                class="image_6"
                src="/static/icon/shoucang.png"
            />
            <text class="font text_7 mt-5">我的收藏</text>
          </view>
          <view class="flex-col items-center self-center" @click="showDeveloping">
            <image
                class="image_6"
                src="/static/icon/qianbao.png"
            />
            <text class="font text_6 mt-5">我的钱包</text>
          </view>

          <view class="flex-col items-center self-center" @click="showDeveloping">
            <image
                class="image_6"
                src="/static/icon/task.png"
            />
            <text class="font text_7 mt-5">任务中心</text>
          </view>

          <view class="flex-col items-center self-center" @click="showDeveloping">
            <image
                class="image_6"
                src="/static/icon/fenxiang.png"
            />
            <text class="font text_7 mt-5">分享有礼</text>
          </view>
        </view>
      </view>
      <view class="flex-col relative section_5">
        <view class="flex-col group_3">
          <view class="flex-row justify-between items-center self-stretch group_4" @click="showDeveloping">
            <view class="flex-row items-center">
              <image
                  class="shrink-0 image_7"
                  src="/static/icon/qingchu.png"
              />
              <text class="font text_9 ml-13">清除所有记录</text>
            </view>
            <image
                class="image_5"
                src="/static/icon/fangxiang.png"
            />
          </view>
          <view class="self-end divider"></view>
        </view>
        <view class="flex-col group_3">
          <view class="flex-row justify-between items-center self-stretch group_4" @click="showDeveloping">
            <view class="flex-row items-center">
              <image
                  class="shrink-0 image_7"
                  src="/static/icon/xieyi.png"
              />
              <text class="font text_9 text_10 ml-13">用户协议</text>
            </view>
            <image
                class="image_5"
                src="/static/icon/fangxiang.png"
            />
          </view>
          <view class="self-end divider"></view>
        </view>

        <view class="flex-row justify-between items-center group_5" @click="showDeveloping">
          <view class="flex-row items-center">
            <image
                class="shrink-0 image_7"
                src="/static/icon/kefu.png"
            />
            <text class="font text_9 text_13 ml-13">问题反馈</text>
          </view>
          <image
              class="image_5"
              src="/static/icon/fangxiang.png"
          />
        </view>

        <view class="flex-row justify-between items-center group_5" @click="handleLogout">
          <view class="flex-row items-center">
            <image
                class="shrink-0 image_7"
                src="/static/icon/quit.png"
            />
            <text class="font text_9 text_13 ml-13">退出登录</text>
          </view>
          <image
              class="image_5"
              src="/static/icon/fangxiang.png"
          />
        </view>
      </view>
    </view>
    </view>
</template>

<script>
export default {
  components: {},
  props: {},
  data() {
    return {};
  },
  computed: {
    isLogin() {
      return !!this.$store.state.userInfo && !!this.$store.state.token;
    },
    userName() {
      return this.$store.state.userInfo?.nickName || this.$store.state.userInfo?.userName || '用户';
    },
    userAvatar() {
      return this.$store.state.userInfo?.avatar || '';
    },
    userRole() {
      return this.$store.state.userInfo?.phonenumber || '';
    }
  },
  methods: {
    handleLoginClick() {
      if (!this.isLogin) {
        uni.navigateTo({
          url: '/pages/h5/login'
        });
      }
    },
    // 暂未开放的功能统一提示
    showDeveloping() {
      uni.showToast({
        title: '该功能暂未开放，敬请期待',
        icon: 'none'
      });
    },
    // 获取用户信息
    async getUserInfo() {
      try {
        const res = await this.$request("/system/user/profile", "GET");
        if (res.data && res.data.user) {
          const userInfo = res.data.user;
          // 保存到本地存储和 store
          uni.setStorageSync('userInfo', userInfo);
          this.$store.commit('login', {
            userInfo: userInfo,
            token: uni.getStorageSync('token')
          });
        }
      } catch (error) {
        console.log('获取用户信息失败:', error);
      }
    },
    // 退出登录
    handleLogout() {
      uni.showModal({
        title: '提示',
        content: '确定要退出登录吗？',
        success: (res) => {
          if (res.confirm) {
            // 清除本地存储
            uni.removeStorageSync('userInfo');
            uni.removeStorageSync('token');

            // 清除 Vuex store
            this.$store.commit('logout');

            // 显示成功提示
            uni.showToast({
              title: '退出登录成功',
              icon: 'success',
              duration: 1500
            });

            // 跳转到登录页面
            setTimeout(() => {
              uni.reLaunch({
                url: '/pages/h5/login'
              });
            }, 1500);
          }
        }
      });
    }
  },
  onShow() {
    // 页面显示时，从本地存储读取用户信息和token
    const userInfo = uni.getStorageSync('userInfo');
    const token = uni.getStorageSync('token');
    if (userInfo && token) {
      this.$store.commit('login', { userInfo, token });
      // 刷新获取最新的用户信息
      this.getUserInfo();
    }
  }
};
</script>

<style scoped lang="css">
.ml-5 {
  margin-left: 10rpx;
}
.mt-9 {
  margin-top: 18rpx;
}
.mt-5 {
  margin-top: 10rpx;
}
.ml-13 {
  margin-left: 26rpx;
}
.page {
  background-color: #f7f7f7;
  mix-blend-mode: NOTTHROUGH;
  width: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  height: 100%;
}
.group {
  height: 1306rpx;
}
.section {
  padding: 38rpx 28rpx 110rpx;
  background-color: #e9ebf7;
  mix-blend-mode: NOTTHROUGH;
}
.image {
  mix-blend-mode: NOTTHROUGH;
  width: 34rpx;
  height: 22rpx;
}
.image_2 {
  mix-blend-mode: NOTTHROUGH;
  width: 30rpx;
  height: 22rpx;
}
.image_3 {
  width: 48rpx;
  height: 22.66rpx;
}
.group_2 {
  padding: 0 2rpx 40rpx;
}
.image_4 {
  border-radius: 81.6rpx;
  mix-blend-mode: NOTTHROUGH;
  width: 136rpx;
  height: 136rpx;
}
.text {
  color: #010204;
  font-size: 44rpx;
  font-family: HarmonyOSSansSC;
  line-height: 40.84rpx;
}
.font {
  font-size: 28rpx;
  font-family: HarmonyOSSansSC;
  line-height: 26.02rpx;
  color: #010204;
}
.text_2 {
  color: #a1a1a1;
  line-height: 26.1rpx;
}
.image_5 {
  width: 40rpx;
  height: 40rpx;
}
.section_2 {
  margin-right: 4rpx;
  padding: 36rpx 32rpx 32rpx 136rpx;
  background-image: url('/static/icon/img_vip.png');
  background-size: 100% 100%;
  background-repeat: no-repeat;
  height: 144rpx;
}
.text_4 {
  margin-top: 52rpx;
  color: #ffffffcc;
  font-size: 24rpx;
  font-family: HarmonyOSSansSC;
  line-height: 22.34rpx;
}
.text-wrapper {
  margin-top: -76rpx;
  padding: 20rpx 0;
  background-image: linear-gradient(180deg, #e0ff38 0%, #f7fb66 100%);
  border-radius: 16rpx;
  mix-blend-mode: NOTTHROUGH;
  overflow: hidden;
  width: 160rpx;
}
.text_3 {
  line-height: 26.06rpx;
}
.section_3 {
  margin-top: -118rpx;
  padding: 42rpx 0 248rpx;
  background-color: #f7f7f7;
  border-radius: 56rpx 56rpx 0rpx 0rpx;
  mix-blend-mode: NOTTHROUGH;
}
.section_4 {
  margin: 0 32rpx;
  padding: 26rpx 44rpx 36rpx 52rpx;
  background-color: #ffffff;
  border-radius: 24rpx;
  mix-blend-mode: NOTTHROUGH;
}
.text_5 {
  margin-top: 88rpx;
  font-size: 26rpx;
  line-height: 24.18rpx;
}
.image_6 {
  width: 80rpx;
  height: 80rpx;
}
.text_6 {
  font-size: 26rpx;
  line-height: 23.9rpx;
}
.text_7 {
  font-size: 26rpx;
  line-height: 24.16rpx;
}
.text_8 {
  margin-top: 92rpx;
  font-size: 26rpx;
  line-height: 24.26rpx;
}
.section_5 {
  margin: -224rpx 32rpx 0;
  background-color: #ffffff;
  border-radius: 24rpx;
  mix-blend-mode: NOTTHROUGH;
  overflow: hidden;
}
.group_3 {
  padding: 0 32rpx;
  border-radius: 24rpx;
}
.group_4 {
  padding: 38rpx 0;
}
.image_7 {
  width: 44rpx;
  height: 44rpx;
}
.text_9 {
  transform: rotate(0deg);
}
.divider {
  background-color: #f8f8f8;
  width: 556rpx;
  height: 2rpx;
}
.text_10 {
  line-height: 26.12rpx;
}
.text_11 {
  line-height: 26.24rpx;
}
.text_12 {
  line-height: 26.34rpx;
}
.group_5 {
  padding: 38rpx 32rpx;
  border-radius: 24rpx;
}
.text_13 {
  line-height: 26.3rpx;
}
.section_6 {
  padding: 16rpx 0;
  background-color: #ffffff;
  mix-blend-mode: NOTTHROUGH;
}
.image_10 {
  width: 150rpx;
  height: 68rpx;
}
.section_7 {
  padding: 2rpx 44rpx 30rpx;
  background-color: #ffffff;
  mix-blend-mode: NOTTHROUGH;
  filter: drop-shadow(0rpx -1rpx 1rpx #0000000d);
}
.pos {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
}
.image_8 {
  width: 64rpx;
  height: 64rpx;
}
.image_9 {
  width: 66rpx;
  height: 64rpx;
}
</style>

<style>
/************************************************************
** 请将全局样式拷贝到项目的全局 CSS 文件或者当前页面的顶部 **
** 否则页面将无法正常显示                                  **
************************************************************/

html {
  font-size: 16px;
}

body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans',
  'Droid Sans', 'Helvetica Neue', 'Microsoft Yahei', sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

view,
image,
text {
  box-sizing: border-box;
  flex-shrink: 0;
}

#app {
  width: 100vw;
  height: 100vh;
}

.flex-row {
  display: flex;
  flex-direction: row;
}

.flex-col {
  display: flex;
  flex-direction: column;
}

.justify-start {
  justify-content: flex-start;
}

.justify-end {
  justify-content: flex-end;
}

.justify-center {
  justify-content: center;
}

.justify-between {
  justify-content: space-between;
}

.justify-around {
  justify-content: space-around;
}

.justify-evenly {
  justify-content: space-evenly;
}

.items-start {
  align-items: flex-start;
}

.items-end {
  align-items: flex-end;
}

.items-center {
  align-items: center;
}

.items-baseline {
  align-items: baseline;
}

.items-stretch {
  align-items: stretch;
}

.self-start {
  align-self: flex-start;
}

.self-end {
  align-self: flex-end;
}

.self-center {
  align-self: center;
}

.self-baseline {
  align-self: baseline;
}

.self-stretch {
  align-self: stretch;
}

.flex-1 {
  flex: 1 1 0%;
}

.flex-auto {
  flex: 1 1 auto;
}

.grow {
  flex-grow: 1;
}

.grow-0 {
  flex-grow: 0;
}

.shrink {
  flex-shrink: 1;
}

.shrink-0 {
  flex-shrink: 0;
}

.relative {
  position: relative;
}

.ml-2 {
  margin-left: 4rpx;
}

.mt-2 {
  margin-top: 4rpx;
}

.ml-4 {
  margin-left: 8rpx;
}

.mt-4 {
  margin-top: 8rpx;
}

.ml-6 {
  margin-left: 12rpx;
}

.mt-6 {
  margin-top: 12rpx;
}

.ml-8 {
  margin-left: 16rpx;
}

.mt-8 {
  margin-top: 16rpx;
}

.ml-10 {
  margin-left: 20rpx;
}

.mt-10 {
  margin-top: 20rpx;
}

.ml-12 {
  margin-left: 24rpx;
}

.mt-12 {
  margin-top: 24rpx;
}

.ml-14 {
  margin-left: 28rpx;
}

.mt-14 {
  margin-top: 28rpx;
}

.ml-16 {
  margin-left: 32rpx;
}

.mt-16 {
  margin-top: 32rpx;
}

.ml-18 {
  margin-left: 36rpx;
}

.mt-18 {
  margin-top: 36rpx;
}

.ml-20 {
  margin-left: 40rpx;
}

.mt-20 {
  margin-top: 40rpx;
}

.ml-22 {
  margin-left: 44rpx;
}

.mt-22 {
  margin-top: 44rpx;
}

.ml-24 {
  margin-left: 48rpx;
}

.mt-24 {
  margin-top: 48rpx;
}

.ml-26 {
  margin-left: 52rpx;
}

.mt-26 {
  margin-top: 52rpx;
}

.ml-28 {
  margin-left: 56rpx;
}

.mt-28 {
  margin-top: 56rpx;
}

.ml-30 {
  margin-left: 60rpx;
}

.mt-30 {
  margin-top: 60rpx;
}

.ml-32 {
  margin-left: 64rpx;
}

.mt-32 {
  margin-top: 64rpx;
}

.ml-34 {
  margin-left: 68rpx;
}

.mt-34 {
  margin-top: 68rpx;
}

.ml-36 {
  margin-left: 72rpx;
}

.mt-36 {
  margin-top: 72rpx;
}

.ml-38 {
  margin-left: 76rpx;
}

.mt-38 {
  margin-top: 76rpx;
}

.ml-40 {
  margin-left: 80rpx;
}

.mt-40 {
  margin-top: 80rpx;
}

.ml-42 {
  margin-left: 84rpx;
}

.mt-42 {
  margin-top: 84rpx;
}

.ml-44 {
  margin-left: 88rpx;
}

.mt-44 {
  margin-top: 88rpx;
}

.ml-46 {
  margin-left: 92rpx;
}

.mt-46 {
  margin-top: 92rpx;
}

.ml-48 {
  margin-left: 96rpx;
}

.mt-48 {
  margin-top: 96rpx;
}

.ml-50 {
  margin-left: 100rpx;
}

.mt-50 {
  margin-top: 100rpx;
}

.ml-52 {
  margin-left: 104rpx;
}

.mt-52 {
  margin-top: 104rpx;
}

.ml-54 {
  margin-left: 108rpx;
}

.mt-54 {
  margin-top: 108rpx;
}

.ml-56 {
  margin-left: 112rpx;
}

.mt-56 {
  margin-top: 112rpx;
}

.ml-58 {
  margin-left: 116rpx;
}

.mt-58 {
  margin-top: 116rpx;
}

.ml-60 {
  margin-left: 120rpx;
}

.mt-60 {
  margin-top: 120rpx;
}

.ml-62 {
  margin-left: 124rpx;
}

.mt-62 {
  margin-top: 124rpx;
}

.ml-64 {
  margin-left: 128rpx;
}

.mt-64 {
  margin-top: 128rpx;
}

.ml-66 {
  margin-left: 132rpx;
}

.mt-66 {
  margin-top: 132rpx;
}

.ml-68 {
  margin-left: 136rpx;
}

.mt-68 {
  margin-top: 136rpx;
}

.ml-70 {
  margin-left: 140rpx;
}

.mt-70 {
  margin-top: 140rpx;
}

.ml-72 {
  margin-left: 144rpx;
}

.mt-72 {
  margin-top: 144rpx;
}

.ml-74 {
  margin-left: 148rpx;
}

.mt-74 {
  margin-top: 148rpx;
}

.ml-76 {
  margin-left: 152rpx;
}

.mt-76 {
  margin-top: 152rpx;
}

.ml-78 {
  margin-left: 156rpx;
}

.mt-78 {
  margin-top: 156rpx;
}

.ml-80 {
  margin-left: 160rpx;
}

.mt-80 {
  margin-top: 160rpx;
}

.ml-82 {
  margin-left: 164rpx;
}

.mt-82 {
  margin-top: 164rpx;
}

.ml-84 {
  margin-left: 168rpx;
}

.mt-84 {
  margin-top: 168rpx;
}

.ml-86 {
  margin-left: 172rpx;
}

.mt-86 {
  margin-top: 172rpx;
}

.ml-88 {
  margin-left: 176rpx;
}

.mt-88 {
  margin-top: 176rpx;
}

.ml-90 {
  margin-left: 180rpx;
}

.mt-90 {
  margin-top: 180rpx;
}

.ml-92 {
  margin-left: 184rpx;
}

.mt-92 {
  margin-top: 184rpx;
}

.ml-94 {
  margin-left: 188rpx;
}

.mt-94 {
  margin-top: 188rpx;
}

.ml-96 {
  margin-left: 192rpx;
}

.mt-96 {
  margin-top: 192rpx;
}

.ml-98 {
  margin-left: 196rpx;
}

.mt-98 {
  margin-top: 196rpx;
}

.ml-100 {
  margin-left: 200rpx;
}

.mt-100 {
  margin-top: 200rpx;
}
</style>