<script setup>
import { defineProps, computed } from 'vue';
import { Home, AlertTriangle, ArrowLeft } from 'lucide-vue-next';
import { useRouter } from 'vue-router';

const router = useRouter();

// تعریف Props برای دریافت پیام خطا از Router
const props = defineProps({
  errorMessage: {
    type: String,
    default: null, // اگر پیامی از router نیامد، از پیام پیش‌فرض استفاده می‌شود
  },
});

// پیام خطای نهایی
const finalMessage = computed(() => {
  return props.errorMessage 
    ? props.errorMessage 
    : 'متأسفانه صفحه‌ای که دنبال آن بودید، در این آدرس وجود ندارد.';
});

// تابع بازگشت به صفحه اصلی
const goHome = () => {
  navigateTo('/');
};
</script>

<template>
  <main class="my-20 text-zinc-200 bg-[#09090b] flex items-center justify-center px-5" dir="rtl">
    <div class="max-w-xl w-full text-center p-8 lg:p-12 bg-zinc-900/70 rounded-3xl border border-zinc-800/50 backdrop-blur-md shadow-2xl">
      
      <AlertTriangle class="w-20 h-20 text-red-500 mx-auto mb-6 opacity-80" />
      <h1 class="text-7xl font-extrabold text-white mb-2 tracking-widest">
        404
      </h1>
      
      <h2 class="text-3xl font-bold text-zinc-300 mb-6 leading-relaxed">
        صفحه پیدا نشد
      </h2>
      <div class="flex flex-col sm:flex-row gap-4 justify-center">
        <button
          @click="goHome"
          class="flex items-center justify-center gap-2 px-6 py-3 bg-red-600 text-sm rounded-xl text-white transition-colors hover:bg-red-700 shadow-md shadow-red-600/30"
        >
          <Home class="w-5 h-5" />
          بازگشت به صفحه اصلی
        </button>
        
        <button
          @click="router.back()"
          class="flex items-center justify-center gap-2 px-6 py-3 bg-zinc-700 text-sm font-medium rounded-xl text-zinc-300 transition-colors hover:bg-zinc-600"
        >
          <ArrowLeft class="w-5 h-5" />
          صفحه قبلی
        </button>
      </div>
      
      <p class="mt-8 text-sm text-zinc-500">
        اگر فکر می‌کنید این یک خطای فنی است، لطفاً به ما گزارش دهید.
      </p>
    </div>
  </main>
</template>