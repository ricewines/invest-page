<template>
  <div class="login-page">
    <div class="login-card">
      <div class="login-title">投资管理后台</div>
      <div class="login-subtitle">统一认证 · 验证码登录</div>

      <van-tabs v-model:active="activeTab" animated>
        <van-tab title="邮箱登录" name="EMAIL">
          <van-field
            v-model="email"
            label="邮箱"
            type="email"
            placeholder="请输入邮箱"
            :disabled="loading"
          />
        </van-tab>
        <van-tab title="手机登录" name="PHONE">
          <van-field
            v-model="phone"
            label="手机号"
            type="tel"
            placeholder="请输入手机号"
            :disabled="loading"
          />
        </van-tab>
      </van-tabs>

      <van-field
        v-model="code"
        label="验证码"
        placeholder="请输入6位验证码"
        :disabled="loading"
        maxlength="6"
      >
        <template #button>
          <van-button
            size="small"
            type="primary"
            plain
            :disabled="counting || loading || !target"
            @click="onSendCode"
          >
            {{ counting ? `${countdown}s 后重发` : '发送验证码' }}
          </van-button>
        </template>
      </van-field>

      <div style="padding: 16px">
        <van-button
          type="primary"
          block
          round
          :loading="loading"
          :disabled="!target || !code"
          @click="onLogin"
        >
          登录
        </van-button>
      </div>

      <div v-if="errorMsg" class="login-error">{{ errorMsg }}</div>
      <div class="login-tip">开发环境验证码固定为 123456</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { login, sendCode, saveTokens } from './index'

const router = useRouter()
const activeTab = ref<'EMAIL' | 'PHONE'>('EMAIL')
const email = ref('')
const phone = ref('')
const code = ref('')
const loading = ref(false)
const errorMsg = ref('')
const countdown = ref(0)
let timer: ReturnType<typeof setInterval> | null = null

const target = computed(() => (activeTab.value === 'EMAIL' ? email.value.trim() : phone.value.trim()))

const startCountdown = () => {
  countdown.value = 60
  timer = setInterval(() => {
    countdown.value--
    if (countdown.value <= 0 && timer) {
      clearInterval(timer)
      timer = null
    }
  }, 1000)
}

const onSendCode = async () => {
  errorMsg.value = ''
  if (!target.value) {
    showToast('请先输入' + (activeTab.value === 'EMAIL' ? '邮箱' : '手机号'))
    return
  }
  try {
    const r = await sendCode(activeTab.value, target.value)
    if (r.code === 1) {
      showToast('验证码已发送')
      startCountdown()
    } else {
      errorMsg.value = r.msg
      showToast(r.msg)
    }
  } catch (e) {
    errorMsg.value = '发送失败，请检查认证服务'
    showToast(errorMsg.value)
  }
}

const onLogin = async () => {
  errorMsg.value = ''
  loading.value = true
  try {
    const r = await login(activeTab.value, target.value, code.value.trim())
    if (r.code === 1 && r.data) {
      saveTokens(r.data)
      showToast('登录成功')
      router.replace('/')
    } else {
      errorMsg.value = r.msg
      showToast(r.msg)
    }
  } catch (e) {
    errorMsg.value = '登录失败，请检查认证服务'
    showToast(errorMsg.value)
  } finally {
    loading.value = false
  }
}

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  background: linear-gradient(160deg, #eef2ff 0%, #f7f8fa 60%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  box-sizing: border-box;
  text-align: left;
}
.login-card {
  width: 100%;
  max-width: 420px;
  background: #fff;
  border-radius: 16px;
  padding: 28px 16px 20px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.06);
}
.login-title {
  text-align: center;
  font-size: 22px;
  font-weight: 600;
  color: #1989fa;
}
.login-subtitle {
  text-align: center;
  font-size: 13px;
  color: #969799;
  margin: 6px 0 20px;
}
.login-error {
  color: #ee0a24;
  font-size: 13px;
  text-align: center;
  padding: 0 16px 8px;
}
.login-tip {
  text-align: center;
  font-size: 12px;
  color: #c8c9cc;
  margin-top: 4px;
}
</style>
