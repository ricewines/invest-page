import {createRouter, createWebHistory} from 'vue-router'
import Operation from './Operation.vue'
import Config from './Config.vue'
import SmsPage from "./SmsPage.vue";
import Login from '../auth/Login.vue'
import {getToken} from '../auth'

const routes = [
    {path: '/', redirect: '/operation'},
    {path: '/login', component: Login, meta: {public: true}},
    {path: '/operation', component: Operation},
    {path: '/config', component: Config},
    {path: '/sms-page', component: SmsPage},
]

const routers = createRouter({
    history: createWebHistory("invest-admin-page"),
    routes
})

// 路由守卫：未登录跳转登录页，已登录不允许回退到登录页
routers.beforeEach((to, from, next) => {
    const token = getToken()
    if (to.meta.public) {
        if (token && to.path === '/login') {
            next('/')
        } else {
            next()
        }
    } else if (!token) {
        next({path: '/login', query: {redirect: to.fullPath}})
    } else {
        next()
    }
})

export default routers
