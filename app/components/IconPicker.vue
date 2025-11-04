<template>
  <div class="relative">
    <div 
      @click="showDropdown = !showDropdown"
      class="cursor-pointer flex items-center justify-between px-3 py-2 bg-zinc-700 border border-zinc-600 rounded-lg text-sm text-white hover:border-red-500 transition-colors"
      :class="{ 'border-red-500': showDropdown }"
    >
      <div class="flex items-center gap-2">
        <span v-if="modelValue" class="text-xl flex items-center gap-2">
          <component :is="getIconComponent(modelValue)" class="w-5 h-5" /> 
          
          <button 
            type="button" 
            @click.stop="clearIcon" 
            title="حذف آیکون"
            class="text-zinc-400 hover:text-red-400 transition-colors p-1 -my-1 -mr-1 rounded-full hover:bg-zinc-600/50"
          >
            <X class="w-4 h-4" />
          </button>
        </span>
        <span v-else class="text-zinc-400">انتخاب آیکون...</span>
      </div>
      <ChevronDown class="w-4 h-4 text-zinc-400 transition-transform" :class="{ 'rotate-180': showDropdown }" />
    </div>

    <div 
      v-if="showDropdown"
      class="absolute z-50 mt-1 w-full bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl p-3"
    >
      <input
        type="text"
        v-model="searchText"
        placeholder="جستجوی آیکون (مثال: telegram, discord)"
        class="w-full px-3 py-2 mb-3 bg-zinc-800 border border-zinc-600 rounded-lg text-sm outline-none focus:border-red-500"
        @keydown.stop
      />
      <div class="max-h-64 overflow-hidden grid grid-cols-4 gap-2 pr-1">
        <button
          v-for="iconName in filteredIcons"
          :key="iconName"
          @click="selectIcon(iconName)"
          type="button"
          class="px-2 py-1 rounded-lg text-xl hover:bg-zinc-700 transition-colors flex justify-center items-center"
          :class="{ 'bg-zinc-600 hover:bg-zinc-600': modelValue === iconName }"
          :title="iconName"
        >
          <component :is="getIconComponent(iconName)" class="w-5 h-5" />
        </button>
        <p v-if="filteredIcons.length === 0" class="col-span-5 text-center text-zinc-500 text-xs py-2">
            نتیجه‌ای یافت نشد.
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { ChevronDown, X } from 'lucide-vue-next' 

import TelegramIcon from '~/components/icons/TelegramIcon.vue'
import DiscordIcon from '~/components/icons/DiscordIcon.vue'


const props = defineProps({
  modelValue: String, // نام آیکون انتخابی فعلی (مثال: 'telegram')
})

const emit = defineEmits(['update:modelValue'])

const showDropdown = ref(false)
const searchText = ref('')

// --- نگاشت (Mapping) نام آیکون به کامپوننت ---

const iconComponentsMap = {
    'telegram': TelegramIcon,
    'discord': DiscordIcon,
}

// 🔑 لیست آیکون‌های موجود برای نمایش در لیست و جستجو
const allSearchableIcons = Object.keys(iconComponentsMap);


// --- منطق رندر دینامیک ---

const getIconComponent = (iconName) => {
    // تبدیل نام آیکون به حروف کوچک و پیدا کردن کامپوننت متناظر
    return iconComponentsMap[iconName.toLowerCase()] || null; 
}

const filteredIcons = computed(() => {
  if (!searchText.value) {
    return allSearchableIcons; 
  }
  const search = searchText.value.toLowerCase()
  return allSearchableIcons.filter(iconName => iconName.includes(search))
})


const clearIcon = () => {
    emit('update:modelValue', ''); 
    showDropdown.value = false;
    searchText.value = '';
}

const selectIcon = (iconName) => {
  emit('update:modelValue', iconName) 
  showDropdown.value = false
}
</script>