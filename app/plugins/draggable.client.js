// plugins/draggable.client.js

import { defineNuxtPlugin } from '#app';
// 🛑 [اصلاح کلیدی]: استفاده از Named Import برای vuedraggable
import { VueDraggableNext } from 'vue-draggable-next'; 

// 🔑 در برخی نسخه ها، ممکن است نیاز باشد که draggable را مستقیماً import کنید
// import Draggable from 'vuedraggable'; 

export default defineNuxtPlugin(nuxtApp => {
    // 🔑 [کلیدی] ثبت سراسری کامپوننت draggable
    // از آنجایی که نام پکیج vuedraggable است، ما باید از نامی که آن اکسپورت می کند استفاده کنیم.
    // در بسیاری از نسخه ها، کامپوننت اصلی با نام Draggable یا VueDraggableNext اکسپورت می شود.
    // ما از نام استاندارد 'draggable' استفاده می کنیم که در تمپلت شما هست.
    nuxtApp.vueApp.component('draggable', VueDraggableNext);
})