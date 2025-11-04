<template>
  <!-- 
    پرده لودینگ سراسری:
    این کامپوننت با استفاده از Transition، هنگام فعال شدن isLoading،
    یک صفحه مشکی/تیره را نمایش داده و پس از پایان لودینگ، به آرامی محو می‌شود.
  -->
  <Transition name="loading-fade">
    <div
      v-if="isLoading"
      class="fixed inset-0 z-[9999] flex items-center justify-center bg-[#09090b] transition-opacity duration-500"
    >
      <!-- محتوای لودر: یک اسپینر ساده -->
      <div class="flex flex-col items-center gap-4">
        <div class="loader-spinner"></div>
        <p class="text-zinc-400 font-medium text-md">در حال بارگذاری ...</p>
      </div>
    </div>
  </Transition>

  <NuxtLayout>
    <div class="max-w-7xl mx-auto">
      <!-- 
        🔑 [کلیدی] افزودن key برای اجبار NuxtPage به رندر مجدد (در صورت نیاز)
        هرچند با لودر، این قسمت کمتر حیاتی است، اما حفظ آن توصیه می‌شود.
      -->
      <NuxtPage :key="$route.fullPath" />
    </div>
  </NuxtLayout>
</template>

<script setup>
import { ref, onMounted } from 'vue'

// 🔑 متغیر وضعیت برای کنترل نمایش پرده لودینگ
const isLoading = ref(true)
const nuxtApp = useNuxtApp()

// 1. هنگام شروع جابجایی (Before Route Change):
// لودر را فعال می‌کند.
nuxtApp.hook('page:start', () => {
    // اگر قبلاً false بود، آن را دوباره true کن
    isLoading.value = true
})

// 2. هنگام پایان جابجایی (After Data Fetching/Page Ready):
// لودر را غیرفعال می‌کند.
nuxtApp.hook('page:finish', () => {
    // تأخیر کوچک برای حس نرم‌تر بودن Transition خروج لودر (300ms)
    setTimeout(() => {
        isLoading.value = false
    }, 300) 
})


// --- کنترل لودینگ در Initial Load (بارگذاری اولیه) ---

onMounted(() => {
    // در اولین لود (بعد از SSR/Hydration) یک تأخیر کوچک اعمال کن
    // تا انیمیشن محو شدن لودر دیده شود و صفحه سریع ناپدید نشود.
    setTimeout(() => {
        if(isLoading.value) { // چک می‌کند که اگر هنوز فعال است، آن را غیرفعال کند.
            isLoading.value = false;
        }
    }, 500); 
})
</script>

<style>
/* --- لودر اسپینر (اختیاری) --- */
.loader-spinner {
  width: 50px;
  height: 50px;
  border: 4px solid #18181b; 
  border-top-color: #ed1c24; /* رنگ اصلی سایت شما (قرمز) */
  border-radius: 50%;
  animation: spin 1s ease-in-out infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* --- Transition پرده لودینگ --- */
/* تعیین می‌کند که پرده لودینگ چگونه ناپدید شود */
.loading-fade-leave-active {
  /* زمان محو شدن: 500ms */
  transition: opacity 0.5s ease-out; 
}

/* حالت نهایی پرده لودینگ در هنگام خروج (کاملاً شفاف) */
.loading-fade-leave-to {
  opacity: 0;
}
</style>