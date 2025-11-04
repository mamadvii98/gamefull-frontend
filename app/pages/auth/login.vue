<script setup>
import { ref } from 'vue'
import { useRouter } from '#app' // 🔑 استفاده از useRouter صحیح Nuxt
import { navigateTo } from '#imports' // 🔑 برای هدایت کاربر بعد از لاگین

// 🔑 [Nuxt Injection]: استفاده از useNuxtApp برای دسترسی به $axios تزریق شده
const { $axios } = useNuxtApp() 

// 🔑 [اصلاح کلیدی] فراخوانی useAuth را در یک خط و به صورت کامل انجام دهید
// فرض بر این است که useAuth در composables/useAuth.js است
const { setToken, isAuthenticated } = useAuth() 

const router = useRouter() 

const username = ref('') 
const password = ref('')
const error = ref(null)
const isLoading = ref(false)

// 🔑 [Nuxt]: تعریف Layout مورد نیاز
definePageMeta({
    // اگر از Layout خاصی استفاده نمی کند، 'none' یا حذف کنید
    layout: 'none', 

    middleware: 'auth'
});


async function handleLogin() {
  // ۱. اول خطاهای قبلی را پاک می‌کنیم
  error.value = null

  // ۲. اعتبارسنجی دستی فیلدها
  if (!username.value || username.value.trim() === '') {
    error.value = 'لطفا ایمیل (نام کاربری) را وارد کنید.'
    return 
  }

  if (!password.value || password.value.trim() === '') {
    error.value = 'لطفا رمز عبور را وارد کنید.'
    return 
  }

  // ۳. فقط اگر فیلدها پر بودند، لودینگ را فعال کن
  isLoading.value = true

  try {
    // ۴. صدا زدن API بک‌اند (استفاده از $axios)
    const response = await $axios.post('/api/auth/login', {
      username: username.value,
      password: password.value,
    })

    // ۵. ذخیره توکن
    setToken(response.data.token)

    // ۶. هدایت کاربر (استفاده از navigateTo برای SSR Safety)
    // 💡 فرض می کنیم مسیر داشبورد /admin/dashboard است
    await navigateTo('/admin/') 
  } catch (err) {
    isLoading.value = false
    if (err.response && err.response.status === 401) {
      error.value = 'نام کاربری یا رمز عبور اشتباه است.'
    } else {
      error.value = 'خطایی در ارتباط با سرور رخ داد.'
    }
  }
}
</script>

<template>
  <div class="max-w-xs mx-auto mt-20">
    <h1 class="text-3xl font-bold text-center text-zinc-200 mb-10">ورود به داشبورد</h1>
    <form
      @submit.prevent="handleLogin"
      class="flex flex-col gap-y-4 bg-zinc-900/50 border-zinc-900 border p-5 rounded-xl"
    >
      <div>
        <label for="username" class="block mb-2 text-zinc-300 text-sm">ایمیل (نام کاربری)</label>
        <input
          type="text"
          id="username"
          v-model="username"
          dir="ltr"
          class="w-full px-4 pt-[12px] pb-[7px] outline-none rounded-lg bg-zinc-800 text-zinc-200"
        />
      </div>
      <div>
        <label for="password" class="block mb-2 text-zinc-300 text-sm">رمز عبور</label>
        <input
          type="password"
          id="password"
          v-model="password"
          dir="ltr"
          class="w-full px-4 pt-[12px] pb-[7px] outline-none rounded-lg bg-zinc-800 text-zinc-200"
        />
      </div>

      <button
        type="submit"
        :disabled="isLoading"
        class="py-2 bg-[#ed1c24] text-sm hover:bg-[#ed1c24]/80 duration-200 rounded-xl cursor-pointer text-white font-bold disabled:bg-gray-500"
      >
        {{ isLoading ? 'در حال ورود...' : 'ورود' }}
      </button>

      <p v-if="error" class="text-red-500 text-center text-sm mt-2">
        {{ error }}
      </p>
    </form>
  </div>
</template>