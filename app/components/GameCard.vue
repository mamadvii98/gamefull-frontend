<template>
  <!-- کارت بازی با استایل مینیمال جدید (کم‌حجم و تمرکز بر تصویر) -->
  <NuxtLink 
    :to="`/game/${post.slug}`"
    class="block relative rounded-2xl overflow-hidden transition-all duration-300 transform group"
  >
    <!-- 1. تصویر کاور بازی -->
    <img
      :src="post.thumbnail || 'https://placehold.co/400x200/1e1e20/zinc-400?text=GAME+FULL'"
      :alt="post.title"
      class="h-32 w-full object-cover object-top rounded-t-2xl transition-transform duration-500"
      loading="lazy"
    />

    <!-- 2. کانتینر اطلاعات (پایین تصویر) -->
    <div
      class="bg-[#151518] flex items-end justify-start p-4 transition-all duration-300 rounded-b-2xl"
    >
      <div>
        <!-- عنوان پست (شبیه به truncate در کد شما) -->
        <h2 class="text-[14px] font-medium text-white group-hover:text-[#ed1c24] duration-300 mb-2 truncate lg:w-64 w-full">
          {{ post.title }}
        </h2>
        
        <!-- متا دیتای پست (بازدید و لایک) -->
        <div class="flex items-center text-xs mt-3 gap-2 text-zinc-400">
          
          <!-- بازدید (Views) -->
          <div class="flex gap-1 items-center">
            <Eye class="w-[15.5px] h-[17.5px] -mt-0.5 text-zinc-300" /> 
            <span class="mt-0.5">{{ post.views ? post.views : 0 }} بازدید</span>
          </div>

          <!-- لایک (Likes) - اگر موجود باشد -->
          <div v-if="post.likes !== undefined" class="flex gap-1 items-center">
            <Heart class="w-4 h-4 text-[#ed1c24] -mt-0.5" /> 
            <span class="mt-0.5">{{ post.likes ? post.likes : 0 }} لایک</span>
          </div>
          
        </div>
      </div>
    </div>
  </NuxtLink>
</template>

<script setup>
// 💡 آیکون‌های مورد نیاز جدید (تاریخ را حذف و Heart را اضافه می‌کنیم)
import { Eye, Heart } from 'lucide-vue-next'; 

// --- Props ---
defineProps({
  post: {
    type: Object,
    required: true,
    default: () => ({
      slug: null,
      title: null,
      // 🔑 پروپرتی thumbnail را حفظ می‌کنیم اما مقدار آن باید همان URL کاور باشد
      thumbnail: null, 
      categoryName: null,
      // 🔑 تاریخ را از استایل جدید حذف می‌کنیم
      views: null,
      likes: null, // 🔑 پروپرتی جدید
    })
  }
});

</script>

<style scoped>
/* در استایل جدید، line-clamp برای عنوان حذف شده و از کلاس truncate استفاده می‌شود */

/* انیمیشن محو شدن و بالا آمدن */
.fade-in-up {
  animation: fadeInUp 0.8s ease-out;
}
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}
</style>