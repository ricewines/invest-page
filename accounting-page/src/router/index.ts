import { createRouter, createWebHistory } from 'vue-router'
import VoucherCreate from '../views/VoucherCreate.vue'
import BalanceSheet from '../views/BalanceSheet.vue'
import Login from '../auth/Login.vue'
import { getToken } from '../auth'

const routes = [
    { path: '/', redirect: '/voucher' },
    { path: '/login', component: Login, meta: { public: true } },
    { path: '/voucher', component: VoucherCreate },
    { path: '/balance-sheet', component: BalanceSheet }
]

const router = createRouter({
    history: createWebHistory("accounting-page"),
    routes
})

// 路由守卫：未登录跳转登录页，已登录不允许回退到登录页
router.beforeEach((to, from, next) => {
    const token = getToken()
    if (to.meta.public) {
        if (token && to.path === '/login') {
            next('/')
        } else {
            next()
        }
    } else if (!token) {
        next({ path: '/login', query: { redirect: to.fullPath } })
    } else {
        next()
    }
})

export default router
