// middleware/auth.ts

export default defineNuxtRouteMiddleware((to, from) => {
  // فرض می‌کنیم useAuth توکن را از کوکی‌ها می‌خواند
  const { token } = useAuth() 

  // 🔑 [تغییر] مسیر صفحه لاگین شما
  const loginPath = '/auth/login'

  // اگر کاربر توکن ندارد
  if (!token.value) {
    
    // و اگر مقصدی که می‌خواهد برود، خود صفحه لاگین نیست
    if (to.path !== loginPath) {
      
      // 🔑 [تغییر] او را به صفحه لاگین صحیح بفرست
      // ما to.path را به عنوان query می‌فرستیم تا بعد از لاگین به همین صفحه برگردد
      return navigateTo({ path: loginPath, query: { redirect: to.path } })
    }
  }
  
  // اگر کاربر توکن دارد و می‌خواهد به صفحه لاگین برود
  if (token.value && to.path === loginPath) {
    
    // 🔑 او را به داشبورد ادمین بفرست (یا هر صفحه‌ای که می‌خواهید)
    return navigateTo('/admin') 
  }

  // در غیر این صورت (لاگین کرده یا صفحه لاگین است)، اجازه دسترسی بده
})